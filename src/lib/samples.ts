import type { WorkloadLine } from "./workload";

/** Made-up but realistic workloads so a visitor can see a full report in one click. */
export interface Sample {
  id: string;
  name: string;
  blurb: string;
  /** Overrides on top of the default line. */
  lines: Partial<Omit<WorkloadLine, "id">>[];
}

const line = (overrides: Partial<Omit<WorkloadLine, "id">>) => overrides;

export const SAMPLES: Sample[] = [
  {
    id: "support",
    name: "Support desk",
    blurb: "Chat bot plus nightly ticket tagging",
    lines: [
      line({
        label: "Support chat bot",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        inputTokens: 4200,
        outputTokens: 350,
        task: "chat",
        quality: "good_enough",
        cachedPrefixPct: 70,
      }),
      line({
        label: "Nightly ticket tagging",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        inputTokens: 900,
        outputTokens: 40,
        task: "classification",
        quality: "cheapest",
        batchablePct: 100,
      }),
    ],
  },
  {
    id: "rag",
    name: "Docs assistant",
    blurb: "RAG over product docs, 15k questions a day",
    lines: [
      line({
        label: "Docs Q&A",
        modelId: "claude-sonnet-5.5",
        requestsPerMonth: 450_000,
        inputTokens: 6000,
        outputTokens: 250,
        task: "rag",
        quality: "good_enough",
        cachedPrefixPct: 25,
      }),
    ],
  },
  {
    id: "agent",
    name: "Coding agent",
    blurb: "Long runs where quality cannot drop",
    lines: [
      line({
        label: "Coding agent",
        modelId: "gemini-4-carbon",
        requestsPerMonth: 3000,
        inputTokens: 30_000,
        outputTokens: 4000,
        task: "agentic",
        quality: "frontier",
        cachedPrefixPct: 60,
      }),
    ],
  },
];
