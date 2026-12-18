import { z } from "zod";
import { MODEL_IDS } from "./pricing/catalog";

export const TASKS = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export type TaskType = (typeof TASKS)[number];

export const QUALITIES = ["frontier", "good_enough", "cheapest"] as const;
export type Quality = (typeof QUALITIES)[number];

export const TASK_LABEL: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABEL: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** Fields the AI intake may mark as inferred rather than stated by the user. */
export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "task",
  "quality",
  "cachedPrefixPct",
  "batchablePct",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

export const LIMITS = {
  maxLines: 8,
  maxRequests: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 400_000,
  maxLabel: 60,
  maxIntakeChars: 1500,
} as const;

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().max(LIMITS.maxLabel),
  modelId: z.enum(MODEL_IDS as [string, ...string[]]),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.maxRequests),
  inputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  outputTokens: z.number().int().min(0).max(LIMITS.maxOutputTokens),
  task: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  cachedPrefixPct: z.number().min(0).max(100),
  batchablePct: z.number().min(0).max(100),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
  inferred: z.array(z.enum(INFERABLE_FIELDS)),
});
export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(LIMITS.maxLines),
});
export type Workload = z.infer<typeof workloadSchema>;

export function newLine(id: string, overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id,
    label: "",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 50_000,
    inputTokens: 1500,
    outputTokens: 400,
    task: "chat",
    quality: "good_enough",
    cachedPrefixPct: 0,
    batchablePct: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    inferred: [],
    ...overrides,
  };
}
