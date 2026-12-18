/**
 * Deterministic cost engine. No AI here, on purpose: the same workload always
 * produces the same report, and every number can be traced by hand.
 *
 * Levers are applied as a waterfall, each one measured on what the previous one left:
 *   1. model downgrade  2. routing  3. prompt caching  4. batch  (5. Meterline, shown on top)
 * So caching is priced on the model we recommend, never on the one being replaced, and
 * the four lever savings always add up to exactly current cost minus optimised cost.
 */
import {
  MODELS,
  PROVIDERS,
  TIER_LABEL,
  getModel,
  type ModelSpec,
  type Tier,
} from "../pricing/catalog";
import { QUALITY_LABEL, TASK_LABEL, type Workload, type WorkloadLine } from "../workload";
import {
  HIGH_SAVINGS_USD,
  LOW_SAVINGS_USD,
  MAX_ROUTE_SHARE,
  MAX_TIER,
  METERLINE_DISCOUNT,
  MIN_ROUTE_SAVING,
  MIN_SWITCH_SAVING,
  MIN_SWITCH_USD,
  ROUTE_SHARE,
  SCENARIO_PARAMS,
  WARM_CACHE_REQUESTS,
  type EngineParams,
} from "./assumptions";

export const ENGINE_VERSION = 2;

const EXPECTED: EngineParams = SCENARIO_PARAMS.expected;

export interface Scenario {
  mainId: string;
  routeId: string | null;
  routeShare: number;
  cache: boolean;
  batch: boolean;
}

export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
}

export interface ModelOption {
  modelId: string;
  name: string;
  provider: string;
  input: number;
  output: number;
  tier: Tier;
  tierLabel: string;
  monthlyCost: number;
  tradeoff: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface LineResult {
  id: string;
  label: string;
  task: string;
  quality: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  currentModel: string;
  currentCost: number;
  recommendedModel: string;
  switched: boolean;
  routeModel: string | null;
  routeShare: number;
  cacheOn: boolean;
  batchOn: boolean;
  optimisedCost: number;
  savings: number;
  levers: LeverSavings;
  meterlineExtra: number;
  change: string;
  reason: string;
  options: ModelOption[];
}

export type Verdict = "high" | "moderate" | "efficient";

/** Monthly savings if caching and routing do worse or better than we expect. */
export interface SavingsRange {
  conservative: number;
  optimistic: number;
}

export interface ReportResult {
  version: number;
  lines: LineResult[];
  totals: {
    current: number;
    optimised: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPct: number;
    levers: LeverSavings;
    meterlineExtraMonthly: number;
  };
  verdict: Verdict;
  /** Absent on reports saved by engine version 1. */
  range?: SavingsRange;
}

const M = 1_000_000;

export function cacheHitRate(requestsPerMonth: number, steadyRate = EXPECTED.cacheHitRate): number {
  return steadyRate * Math.min(1, requestsPerMonth / WARM_CACHE_REQUESTS);
}

export function routeShareFor(line: WorkloadLine, params: EngineParams = EXPECTED): number {
  return Math.min(MAX_ROUTE_SHARE, ROUTE_SHARE[line.task] * params.routeShareScale);
}

/**
 * A cache the user already runs is a fact about today, not a guess about a change,
 * so scenarios never re-price it: only caching we newly recommend moves with them.
 */
function steadyCacheRate(line: WorkloadLine, params: EngineParams): number {
  return line.alreadyCaching ? EXPECTED.cacheHitRate : params.cacheHitRate;
}

/** Monthly cost of sending `requests` to one model. `lineRequests` drives cache warmth. */
function modelCost(
  model: ModelSpec,
  line: WorkloadLine,
  requests: number,
  cache: boolean,
  batch: boolean,
  params: EngineParams,
): number {
  const discount = batch ? model.batchDiscount : 0;
  const batchShare = discount > 0 ? line.batchablePct / 100 : 0;
  const liveShare = 1 - batchShare;

  // Caching is only priced on live traffic: batch jobs are billed at the batch rate and
  // providers do not consistently stack the two discounts (Groq explicitly does not).
  let liveInputRate = model.input;
  const prefixShare = line.cachedPrefixPct / 100;
  const prefixTokens = line.inputTokens * prefixShare;
  if (
    cache &&
    model.cacheRead !== null &&
    prefixTokens >= PROVIDERS[model.provider].minCacheTokens
  ) {
    const hit = cacheHitRate(line.requestsPerMonth, steadyCacheRate(line, params));
    const prefixRate = hit * model.cacheRead + (1 - hit) * (model.cacheWrite ?? model.input);
    liveInputRate = (1 - prefixShare) * model.input + prefixShare * prefixRate;
  }

  const inputCost =
    ((requests * line.inputTokens) / M) *
    (liveShare * liveInputRate + batchShare * model.input * (1 - discount));
  const outputCost =
    ((requests * line.outputTokens) / M) * model.output * (liveShare + batchShare * (1 - discount));
  return inputCost + outputCost;
}

export function scenarioCost(
  line: WorkloadLine,
  s: Scenario,
  params: EngineParams = EXPECTED,
): number {
  const main = getModel(s.mainId);
  if (!main) throw new Error(`Unknown model: ${s.mainId}`);
  const route = s.routeId ? getModel(s.routeId) : undefined;
  const share = route ? s.routeShare : 0;
  const mainCost = modelCost(
    main,
    line,
    line.requestsPerMonth * (1 - share),
    s.cache,
    s.batch,
    params,
  );
  const routeCost = route
    ? modelCost(route, line, line.requestsPerMonth * share, s.cache, s.batch, params)
    : 0;
  return mainCost + routeCost;
}

interface Plan {
  scenario: Scenario;
  /** Cost after each waterfall step: [downgrade, routing, caching, batch]. */
  steps: [number, number, number, number];
}

/** Best pricing-lever plan for a line if `main` handled it. */
function planFor(line: WorkloadLine, main: ModelSpec, params: EngineParams): Plan {
  const share = routeShareFor(line, params);
  let scenario: Scenario = {
    mainId: main.id,
    routeId: null,
    routeShare: 0,
    cache: line.alreadyCaching,
    batch: line.alreadyBatching,
  };
  const afterDowngrade = scenarioCost(line, scenario, params);

  // Routing: only when the user has not pinned the workload to frontier quality.
  let afterRouting = afterDowngrade;
  if (line.quality !== "frontier") {
    const floor = Math.min(4, MAX_TIER[line.task][line.quality] + 1);
    let best: { cost: number; id: string } | null = null;
    for (const candidate of MODELS) {
      if (candidate.tier <= main.tier || candidate.tier > floor) continue;
      const trial = { ...scenario, routeId: candidate.id, routeShare: share };
      const cost = scenarioCost(line, trial, params);
      if (!best || cost < best.cost) best = { cost, id: candidate.id };
    }
    if (best && best.cost < afterDowngrade * (1 - MIN_ROUTE_SAVING)) {
      scenario = { ...scenario, routeId: best.id, routeShare: share };
      afterRouting = best.cost;
    }
  }

  let afterCaching = afterRouting;
  if (!scenario.cache && line.cachedPrefixPct > 0) {
    const cost = scenarioCost(line, { ...scenario, cache: true }, params);
    if (cost < afterRouting) {
      scenario = { ...scenario, cache: true };
      afterCaching = cost;
    }
  }

  let afterBatch = afterCaching;
  if (!scenario.batch && line.batchablePct > 0) {
    const cost = scenarioCost(line, { ...scenario, batch: true }, params);
    if (cost < afterCaching) {
      scenario = { ...scenario, batch: true };
      afterBatch = cost;
    }
  }

  return { scenario, steps: [afterDowngrade, afterRouting, afterCaching, afterBatch] };
}

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export function analyseLine(line: WorkloadLine, params: EngineParams = EXPECTED): LineResult {
  const current = getModel(line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  const currentCost = scenarioCost(
    line,
    {
      mainId: current.id,
      routeId: null,
      routeShare: 0,
      cache: line.alreadyCaching,
      batch: line.alreadyBatching,
    },
    params,
  );

  const maxTier = MAX_TIER[line.task][line.quality];
  const currentPlan = planFor(line, current, params);
  const candidates = MODELS.filter((m) => m.id !== current.id && m.tier <= maxTier)
    .map((model) => ({ model, plan: planFor(line, model, params) }))
    // A "downgrade" must be cheaper before any other lever is applied.
    .filter((c) => c.plan.steps[0] < currentCost)
    .sort((a, b) => a.plan.steps[3] - b.plan.steps[3]);

  const best = candidates[0];
  const switched =
    best !== undefined &&
    best.plan.steps[3] < currentPlan.steps[3] * (1 - MIN_SWITCH_SAVING) &&
    currentPlan.steps[3] - best.plan.steps[3] >= MIN_SWITCH_USD;
  const chosen = switched && best ? best : { model: current, plan: currentPlan };
  const [afterDowngrade, afterRouting, afterCaching, afterBatch] = chosen.plan.steps;

  const levers: LeverSavings = {
    downgrade: currentCost - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    caching: afterRouting - afterCaching,
    batch: afterCaching - afterBatch,
  };
  const route = chosen.plan.scenario.routeId ? getModel(chosen.plan.scenario.routeId) : undefined;

  const taskLabel = TASK_LABEL[line.task].toLowerCase();
  const changes: string[] = [];
  if (switched) changes.push(`Switch to ${chosen.model.name}`);
  if (route)
    changes.push(`route ${pct(chosen.plan.scenario.routeShare)} of requests to ${route.name}`);
  if (levers.caching > 0) changes.push("cache the repeated prefix");
  if (levers.batch > 0) changes.push(`batch the ${Math.round(line.batchablePct)}% that can wait`);
  const change =
    changes.length > 0
      ? changes.join(", ").replace(/^./, (c) => c.toUpperCase())
      : `Keep ${current.name} as it is`;

  let reason: string;
  if (switched) {
    reason = `${chosen.model.name} is in our ${TIER_LABEL[chosen.model.tier]} tier, which meets "${QUALITY_LABEL[line.quality].toLowerCase()}" for ${taskLabel}, and its list price for this token mix is ${pct(1 - afterDowngrade / currentCost)} lower than ${current.name}.`;
  } else if (line.quality === "frontier") {
    reason = `You asked to stay frontier, so the model stays put and any savings come from pricing levers only.`;
  } else if (current.tier > maxTier || candidates.length === 0) {
    reason = `${current.name} is already at or below the cheapest tier we would recommend for ${taskLabel}, so there is no cheaper model that meets your bar.`;
  } else {
    reason = `Cheaper models that meet your bar would save under ${pct(MIN_SWITCH_SAVING)} of this line or less than $${MIN_SWITCH_USD} a month, which is not worth a migration.`;
  }

  const options: ModelOption[] = [
    { model: chosen.model, plan: chosen.plan },
    ...candidates.filter((c) => c.model.id !== chosen.model.id),
  ]
    .slice(0, 3)
    .map(({ model, plan }) => ({
      modelId: model.id,
      name: model.name,
      provider: PROVIDERS[model.provider].name,
      input: model.input,
      output: model.output,
      tier: model.tier,
      tierLabel: TIER_LABEL[model.tier],
      monthlyCost: plan.steps[3],
      tradeoff:
        model.provider !== current.provider
          ? `${model.tradeoff} Different provider, so prompts and SDK calls need migrating.`
          : model.tradeoff,
      isCurrent: model.id === current.id,
      isRecommended: model.id === chosen.model.id,
    }));

  return {
    id: line.id,
    label: line.label || TASK_LABEL[line.task],
    task: TASK_LABEL[line.task],
    quality: QUALITY_LABEL[line.quality],
    requestsPerMonth: line.requestsPerMonth,
    inputTokens: line.inputTokens,
    outputTokens: line.outputTokens,
    currentModel: current.name,
    currentCost,
    recommendedModel: chosen.model.name,
    switched,
    routeModel: route ? route.name : null,
    routeShare: route ? chosen.plan.scenario.routeShare : 0,
    cacheOn: chosen.plan.scenario.cache,
    batchOn: chosen.plan.scenario.batch,
    optimisedCost: afterBatch,
    savings: currentCost - afterBatch,
    levers,
    meterlineExtra: afterBatch * METERLINE_DISCOUNT,
    change,
    reason,
    options,
  };
}

function savingsUnder(workload: Workload, params: EngineParams): number {
  return workload.lines.reduce((t, line) => t + analyseLine(line, params).savings, 0);
}

/**
 * Savings under the conservative and optimistic assumption sets. The expected plan is
 * always still available, so a pessimistic case can never beat it and an optimistic
 * case can never do worse: the bounds are clamped around the expected figure.
 */
export function savingsRange(workload: Workload, expected: number): SavingsRange {
  return {
    conservative: Math.min(expected, savingsUnder(workload, SCENARIO_PARAMS.conservative)),
    optimistic: Math.max(expected, savingsUnder(workload, SCENARIO_PARAMS.optimistic)),
  };
}

export function analyseWorkload(workload: Workload): ReportResult {
  const lines = workload.lines.map((line) => analyseLine(line));
  const sum = (pick: (l: LineResult) => number) => lines.reduce((t, l) => t + pick(l), 0);
  const current = sum((l) => l.currentCost);
  const optimised = sum((l) => l.optimisedCost);
  const monthlySavings = current - optimised;
  const savingsPct = current > 0 ? monthlySavings / current : 0;

  const verdict: Verdict =
    monthlySavings >= HIGH_SAVINGS_USD
      ? "high"
      : monthlySavings < LOW_SAVINGS_USD
        ? "efficient"
        : "moderate";

  return {
    version: ENGINE_VERSION,
    lines,
    totals: {
      current,
      optimised,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      savingsPct,
      levers: {
        downgrade: sum((l) => l.levers.downgrade),
        routing: sum((l) => l.levers.routing),
        caching: sum((l) => l.levers.caching),
        batch: sum((l) => l.levers.batch),
      },
      meterlineExtraMonthly: optimised * METERLINE_DISCOUNT,
    },
    verdict,
    range: savingsRange(workload, monthlySavings),
  };
}
