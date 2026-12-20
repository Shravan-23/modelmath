import { describe, expect, it } from "vitest";
import { parseUsageCsv } from "@/lib/csv-import";

describe("parseUsageCsv", () => {
  it("imports an OpenAI-style usage CSV and aggregates by model", () => {
    const csv = [
      "date,model,num_model_requests,n_context_tokens_total,n_generated_tokens_total",
      "2026-12-01,gpt-4o,1000,2000000,400000",
      "2026-12-02,gpt-4o,1000,2000000,400000",
      "2026-12-01,gpt-4o-mini,5000,3000000,250000",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.lines).toHaveLength(2);
    // Scaled from 2 distinct days to a 30-day month: 2000 * 15 = 30000
    expect(res.lines[0]?.modelId).toBe("gpt-6.2-sol");
    expect(res.lines[0]?.requestsPerMonth).toBe(30000);
    expect(res.lines[0]?.inputTokens).toBe(2000);
    expect(res.lines[0]?.outputTokens).toBe(400);
    expect(res.lines[1]?.modelId).toBe("gpt-6.1-terra");
  });

  it("imports an Anthropic-style CSV with cache read tokens", () => {
    const csv = [
      "usage_date_utc,model,requests,uncached_input_tokens,cache_read_input_tokens,output_tokens",
      "2026-12-01,claude-sonnet-5.5,1000,1000000,3000000,500000",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.lines[0]?.modelId).toBe("claude-sonnet-5.5");
    expect(res.lines[0]?.cachedPrefixPct).toBe(75);
    expect(res.lines[0]?.inferred).not.toContain("modelId");
    expect(res.lines[0]?.inferred).not.toContain("requestsPerMonth");
  });

  it("rejects CSVs missing required model or token columns", () => {
    const res = parseUsageCsv("foo,bar\n1,2");
    expect(res.ok).toBe(false);
  });

  it("rejects empty or header-only CSVs", () => {
    const res = parseUsageCsv("model,input_tokens,output_tokens\n");
    expect(res.ok).toBe(false);
  });
});
