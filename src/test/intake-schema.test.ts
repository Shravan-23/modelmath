import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "@/lib/intake/schema";

const line = {
  label: "Support chat bot",
  model_id: "gpt-6.3-astra",
  requests_per_month: 40000,
  input_tokens: 3500,
  output_tokens: 350,
  task: "chat",
  quality: "good_enough",
  cached_prefix_pct: 60,
  batchable_pct: 0,
  inferred: ["inputTokens", "outputTokens", "quality", "cachedPrefixPct"],
};

describe("LLM intake output validation", () => {
  it("accepts well-formed output and keeps the inferred markers", () => {
    const result = parseIntakeOutput(
      JSON.stringify({ lines: [line], notes: "Token counts are estimates." }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]?.modelId).toBe("gpt-6.3-astra");
    expect(result.lines[0]?.inferred).toContain("inputTokens");
    expect(result.lines[0]?.alreadyCaching).toBe(false);
  });

  it("rejects text that is not JSON", () => {
    expect(parseIntakeOutput("Sure! Here is your workload: ...").ok).toBe(false);
  });

  it("rejects a model id that is not in the catalog", () => {
    const result = parseIntakeOutput(
      JSON.stringify({ lines: [{ ...line, model_id: "gpt-4" }], notes: "" }),
    );
    expect(result.ok).toBe(false);
  });

  it("rejects out-of-range numbers instead of clamping them", () => {
    const tooBig = { ...line, input_tokens: 50_000_000 };
    const negative = { ...line, requests_per_month: -5 };
    const badShare = { ...line, cached_prefix_pct: 140 };
    for (const bad of [tooBig, negative, badShare]) {
      expect(parseIntakeOutput(JSON.stringify({ lines: [bad], notes: "" })).ok).toBe(false);
    }
  });

  it("rejects missing fields, empty line lists and unknown inferred markers", () => {
    const { task: _task, ...missing } = line;
    expect(parseIntakeOutput(JSON.stringify({ lines: [missing], notes: "" })).ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ lines: [], notes: "" })).ok).toBe(false);
    expect(
      parseIntakeOutput(JSON.stringify({ lines: [{ ...line, inferred: ["price"] }], notes: "" }))
        .ok,
    ).toBe(false);
  });
});
