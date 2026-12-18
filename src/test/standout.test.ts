import { describe, expect, it } from "vitest";
import { buildActionPlan } from "@/lib/engine/actions";
import { SCENARIO_PARAMS } from "@/lib/engine/assumptions";
import { analyseLine, analyseWorkload, savingsRange } from "@/lib/engine/engine";
import { explainLine } from "@/lib/engine/explain";
import { NO_CHANGE, applyWhatIf } from "@/lib/engine/whatif";
import { SAMPLES } from "@/lib/samples";
import { newLine, workloadSchema, type Workload } from "@/lib/workload";

const rag = newLine("a", {
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 400_000,
  inputTokens: 6000,
  outputTokens: 500,
  task: "rag",
  quality: "cheapest",
  cachedPrefixPct: 60,
  batchablePct: 30,
});
const workload: Workload = { lines: [rag] };

describe("what-if adjustments", () => {
  it("changes nothing when no control is moved", () => {
    expect(applyWhatIf(workload, NO_CHANGE)).toEqual(workload);
  });

  it("doubling traffic doubles today's spend exactly", () => {
    const flat = { lines: [newLine("b", { requestsPerMonth: 100_000 })] };
    const base = analyseWorkload(flat).totals.current;
    const doubled = analyseWorkload(applyWhatIf(flat, { ...NO_CHANGE, trafficMultiplier: 2 }));
    expect(doubled.totals.current).toBeCloseTo(base * 2, 6);
  });

  it("forcing frontier quality keeps every line on a frontier model with no routing", () => {
    const r = analyseWorkload(applyWhatIf(workload, { ...NO_CHANGE, quality: "frontier" }));
    for (const option of r.lines[0]?.options ?? []) expect(option.tier).toBe(1);
    expect(r.lines[0]?.routeModel).toBeNull();
    expect(r.totals.levers.routing).toBe(0);
    expect(r.totals.monthlySavings).toBeLessThan(analyseWorkload(workload).totals.monthlySavings);
  });

  it("keeps out-of-range controls inside the limits the form accepts", () => {
    const wild = applyWhatIf(workload, {
      trafficMultiplier: 9999,
      quality: null,
      batchablePct: 400,
      cachedPrefixPct: -20,
    });
    expect(workloadSchema.safeParse(wild).success).toBe(true);
    expect(wild.lines[0]?.requestsPerMonth).toBe(rag.requestsPerMonth * 5);
    expect(wild.lines[0]?.batchablePct).toBe(100);
    expect(wild.lines[0]?.cachedPrefixPct).toBe(0);
  });
});

describe("savings range", () => {
  it("orders conservative <= expected <= optimistic", () => {
    for (const sample of SAMPLES) {
      const w = { lines: sample.lines.map((l, i) => newLine(`s${i}`, l)) };
      const r = analyseWorkload(w);
      expect(r.range?.conservative).toBeLessThanOrEqual(r.totals.monthlySavings);
      expect(r.range?.optimistic).toBeGreaterThanOrEqual(r.totals.monthlySavings);
    }
  });

  it("moves when the saving depends on caching or routing forecasts", () => {
    const r = analyseWorkload(workload);
    expect(r.range?.conservative).toBeLessThan(r.totals.monthlySavings);
    expect(r.range?.optimistic).toBeGreaterThan(r.totals.monthlySavings);
  });

  it("does not move when the saving is batch pricing only", () => {
    const batchOnly = {
      lines: [newLine("c", { modelId: "claude-opus-5.5", quality: "frontier", batchablePct: 40 })],
    };
    const r = analyseWorkload(batchOnly);
    expect(r.totals.monthlySavings).toBeGreaterThan(0);
    expect(r.range?.conservative).toBeCloseTo(r.totals.monthlySavings, 6);
    expect(r.range?.optimistic).toBeCloseTo(r.totals.monthlySavings, 6);
  });

  it("never re-prices a cache the user already runs", () => {
    const line = newLine("d", {
      modelId: "claude-opus-5.5",
      quality: "frontier",
      inputTokens: 8000,
      cachedPrefixPct: 80,
      alreadyCaching: true,
    });
    const expected = analyseLine(line).currentCost;
    expect(analyseLine(line, SCENARIO_PARAMS.conservative).currentCost).toBe(expected);
    expect(savingsRange({ lines: [line] }, 0)).toEqual({ conservative: 0, optimistic: 0 });
  });
});

describe("action plan and explanations", () => {
  const result = analyseWorkload(workload);

  it("lists every lever that saves money, biggest first, adding up to the total", () => {
    const actions = buildActionPlan(workload, result);
    expect(actions.length).toBeGreaterThan(1);
    for (let i = 1; i < actions.length; i++) {
      expect(actions[i - 1]?.monthlySaving).toBeGreaterThanOrEqual(actions[i]?.monthlySaving ?? 0);
    }
    const sum = actions.reduce((t, a) => t + a.monthlySaving, 0);
    expect(sum).toBeCloseTo(result.totals.monthlySavings, 6);
  });

  it("has no actions for an already-efficient setup", () => {
    const lean = {
      lines: [
        newLine("e", {
          modelId: "gpt-6-luna",
          task: "classification",
          quality: "cheapest",
          requestsPerMonth: 20_000,
          inputTokens: 500,
          outputTokens: 20,
        }),
      ],
    };
    expect(buildActionPlan(lean, analyseWorkload(lean))).toEqual([]);
  });

  it("separates arithmetic from assumptions and links the price source", () => {
    const line = result.lines[0];
    if (!line) throw new Error("no line");
    const e = explainLine(rag, line);
    expect(e.calculated.join(" ")).toContain("400,000 requests");
    expect(e.assumed.some((a) => a.startsWith("Quality bar"))).toBe(true);
    expect(e.assumed.some((a) => a.startsWith("Caching"))).toBe(line.levers.caching > 0);
    expect(e.cautions.length).toBeGreaterThan(0);
    expect(e.sources.length).toBeGreaterThan(0);
    for (const s of e.sources) expect(s.url).toMatch(/^https:\/\//);
  });
});
