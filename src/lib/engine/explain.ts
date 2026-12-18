/**
 * Turns one line of a report into the evidence behind it: what is plain arithmetic on
 * published prices, what is an assumption, and when not to follow the advice.
 * Deterministic text built from the same constants the engine uses.
 */
import {
  PRICES_CHECKED_ON,
  MODELS,
  PROVIDERS,
  TIER_LABEL,
  getModel,
  type ModelSpec,
} from "../pricing/catalog";
import { QUALITY_LABEL, TASK_LABEL, type TaskType, type WorkloadLine } from "../workload";
import { MAX_TIER, WARM_CACHE_REQUESTS } from "./assumptions";
import { cacheHitRate, type LineResult } from "./engine";

export interface Explanation {
  /** Exact: follows from the numbers entered and published list prices. */
  calculated: string[];
  /** Judgment or forecast: could turn out differently for this workload. */
  assumed: string[];
  /** Conditions under which the recommendation is the wrong call. */
  cautions: string[];
  sources: { name: string; url: string }[];
  checkedOn: string;
}

const TASK_CAUTION: Record<TaskType, string> = {
  chat: "Tone, refusals and multi-turn memory differ between models. Replay real conversations before moving customer-facing chat.",
  classification:
    "Check accuracy on your rarest labels, not the average: small models fail on the edge cases first.",
  summarisation:
    "Cheaper models drop details in long documents. Compare summaries on your longest inputs.",
  code: "Measure with your own test suite. A model that writes plausible code that fails review costs more than it saves.",
  rag: "Smaller models are more likely to answer from memory instead of the retrieved context. Check citations on questions with no answer in the docs.",
  agentic:
    "Errors compound across steps, so a small drop per step becomes a large drop per task. Measure whole-task success, not single calls.",
};

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

function rate(n: number): string {
  return n < 0.1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`;
}

function priceLine(model: ModelSpec): string {
  return `${model.name} list price: ${rate(model.input)} per 1M input tokens, ${rate(model.output)} per 1M output tokens (${PROVIDERS[model.provider].name}).`;
}

export function explainLine(line: WorkloadLine, result: LineResult): Explanation {
  const current = getModel(line.modelId);
  const picked = result.options.find((o) => o.isRecommended);
  const recommended = picked ? getModel(picked.modelId) : undefined;
  const calculated: string[] = [];
  const assumed: string[] = [];
  const cautions: string[] = [];
  const models: ModelSpec[] = [];

  if (current) {
    models.push(current);
    calculated.push(
      `Today: ${fmt(line.requestsPerMonth)} requests × (${fmt(line.inputTokens)} input + ${fmt(line.outputTokens)} output tokens) on ${current.name}.`,
    );
    calculated.push(priceLine(current));
  }
  if (recommended && recommended.id !== current?.id) {
    models.push(recommended);
    calculated.push(priceLine(recommended));
  }

  const maxTier = MAX_TIER[line.task][line.quality];
  assumed.push(
    `Quality bar: for ${TASK_LABEL[line.task].toLowerCase()} marked "${QUALITY_LABEL[line.quality].toLowerCase()}" we go no lower than the ${TIER_LABEL[maxTier]} tier. Tiers are our judgment from public benchmarks, not a test on your prompts.`,
  );

  const route = result.routeModel ? MODELS.find((m) => m.name === result.routeModel) : undefined;
  if (route && !models.includes(route)) {
    models.push(route);
    calculated.push(priceLine(route));
  }
  if (result.routeModel) {
    assumed.push(
      `Routing: ${Math.round(result.routeShare * 100)}% of requests are easy enough for ${result.routeModel}. Your real share depends on your traffic and your router.`,
    );
    cautions.push(
      "Routing needs something to decide which requests are easy. If you cannot build or buy that, ignore the routing saving.",
    );
  }
  if (result.levers.caching > 0) {
    const hit = cacheHitRate(line.requestsPerMonth);
    assumed.push(
      `Caching: ${Math.round(line.cachedPrefixPct)}% of each prompt repeats (your entry) and ${Math.round(hit * 100)}% of requests find it cached. Below ${fmt(WARM_CACHE_REQUESTS)} requests a month the cache goes cold between calls, so we assume fewer hits.`,
    );
    cautions.push(
      "Caching only pays if the repeated part comes first in the prompt and stays byte-for-byte identical.",
    );
  }
  if (result.levers.batch > 0) {
    assumed.push(
      `Batch: ${Math.round(line.batchablePct)}% of requests can wait up to 24 hours (your entry). The discount itself is the provider's published rate.`,
    );
    cautions.push("Batch results can take up to a day. Anything a user is waiting on stays live.");
  }

  if (result.switched) {
    cautions.push(TASK_CAUTION[line.task]);
    if (current && recommended && current.provider !== recommended.provider) {
      cautions.push(
        `${recommended.name} is from a different provider: prompts, SDK calls, rate limits and data-processing terms all need checking before you move.`,
      );
    }
  }

  const seen = new Set<string>();
  const sources = models
    .map((m) => PROVIDERS[m.provider])
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .map((p) => ({ name: `${p.name} pricing`, url: p.pricingUrl }));

  return { calculated, assumed, cautions, sources, checkedOn: PRICES_CHECKED_ON };
}
