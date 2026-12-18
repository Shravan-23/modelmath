import { describe, expect, it } from "vitest";
import { METERLINE_DISCOUNT } from "@/lib/engine/assumptions";
import { analyseLine, analyseWorkload, scenarioCost } from "@/lib/engine/engine";
import { getModel } from "@/lib/pricing/catalog";
import { newLine } from "@/lib/workload";

const base = (overrides: Parameters<typeof newLine>[1] = {}) => newLine("t", overrides);

describe("cost engine", () => {
  it("prices the current setup from published per-token rates", () => {
    // 100k requests x 1,000 in x 500 out on GPT-6.3 Astra ($8 in / $40 out per 1M)
    const line = base({
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      inputTokens: 1000,
      outputTokens: 500,
    });
    // input: 100M tokens x $8 = $800; output: 50M x $40 = $2,000
    expect(analyseLine(line).currentCost).toBeCloseTo(2800, 6);
  });

  it("never downgrades a line marked must stay frontier", () => {
    const result = analyseLine(
      base({ modelId: "gpt-6.3-astra", quality: "frontier", task: "classification" }),
    );
    for (const option of result.options) expect(option.tier).toBe(1);
    expect(result.routeModel).toBeNull();
    expect(result.levers.routing).toBe(0);
  });

  it("recommends a cheaper model that still meets the quality bar", () => {
    const result = analyseLine(
      base({ modelId: "claude-fable-5.2", quality: "good_enough", task: "chat" }),
    );
    expect(result.switched).toBe(true);
    const picked = result.options.find((o) => o.isRecommended);
    expect(picked?.tier).toBeLessThanOrEqual(2);
    expect(result.optimisedCost).toBeLessThan(result.currentCost);
  });

  it("does not double-count: lever savings add up to exactly current minus optimised", () => {
    const line = base({
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 400_000,
      inputTokens: 6000,
      outputTokens: 500,
      task: "rag",
      quality: "cheapest",
      cachedPrefixPct: 60,
      batchablePct: 30,
    });
    const r = analyseLine(line);
    const levers = r.levers.downgrade + r.levers.routing + r.levers.caching + r.levers.batch;
    expect(levers).toBeCloseTo(r.currentCost - r.optimisedCost, 6);
    expect(r.savings).toBeCloseTo(levers, 6);
    for (const v of Object.values(r.levers)) expect(v).toBeGreaterThanOrEqual(0);
  });

  it("prices caching on the recommended model, not the one being replaced", () => {
    const line = base({
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000,
      inputTokens: 5000,
      outputTokens: 300,
      task: "chat",
      quality: "good_enough",
      cachedPrefixPct: 70,
    });
    const r = analyseLine(line);
    expect(r.switched).toBe(true);
    // What caching would have "saved" had we priced it on the original, dearer model.
    const off = {
      mainId: "gpt-6.3-astra",
      routeId: null,
      routeShare: 0,
      cache: false,
      batch: false,
    };
    const naive = scenarioCost(line, off) - scenarioCost(line, { ...off, cache: true });
    expect(r.levers.caching).toBeGreaterThan(0);
    expect(r.levers.caching).toBeLessThan(naive);
  });

  it("claims no batch savings when nothing can wait, or the provider has no batch API", () => {
    expect(analyseLine(base({ batchablePct: 0 })).levers.batch).toBe(0);
    const line = base({ modelId: "deepseek-flash", batchablePct: 100 });
    const scenario = {
      mainId: "deepseek-flash",
      routeId: null,
      routeShare: 0,
      cache: false,
      batch: false,
    };
    expect(getModel("deepseek-flash")?.batchDiscount).toBe(0);
    expect(scenarioCost(line, { ...scenario, batch: true })).toBe(scenarioCost(line, scenario));
  });

  it("applies the batch discount only to the share that can wait", () => {
    const line = base({
      modelId: "claude-sonnet-5.5",
      quality: "frontier",
      requestsPerMonth: 10_000,
      batchablePct: 40,
    });
    const r = analyseLine({ ...line, modelId: "claude-opus-5.5" });
    // 50% off 40% of traffic = 20% of the bill
    expect(r.levers.batch).toBeCloseTo(r.currentCost * 0.2, 6);
  });

  it("skips caching when the repeated prefix is under the provider minimum", () => {
    const r = analyseLine(
      base({
        modelId: "claude-opus-5.5",
        quality: "frontier",
        inputTokens: 1000,
        cachedPrefixPct: 50,
      }),
    );
    expect(r.levers.caching).toBe(0); // 500 tokens < 1,024
  });

  it("does not invent savings for an already-efficient setup", () => {
    const report = analyseWorkload({
      lines: [
        base({
          modelId: "gpt-6-luna",
          task: "classification",
          quality: "cheapest",
          requestsPerMonth: 20_000,
          inputTokens: 500,
          outputTokens: 20,
        }),
      ],
    });
    expect(report.verdict).toBe("efficient");
    expect(report.totals.monthlySavings).toBe(0);
    expect(report.lines[0]?.switched).toBe(false);
  });

  it("shows Meterline as a flat 20% on top of the optimised spend, outside the levers", () => {
    const report = analyseWorkload({
      lines: [base({ modelId: "claude-fable-5.2", requestsPerMonth: 2_000_000 })],
    });
    expect(report.verdict).toBe("high");
    expect(report.totals.meterlineExtraMonthly).toBeCloseTo(
      report.totals.optimised * METERLINE_DISCOUNT,
      6,
    );
    expect(report.totals.annualSavings).toBeCloseTo(
      (report.totals.current - report.totals.optimised) * 12,
      6,
    );
  });
});
