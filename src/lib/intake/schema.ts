/**
 * Contract for what the LLM may return from plain-English intake, and the code that
 * refuses anything else. The model's output is treated as untrusted input.
 */
import { z } from "zod";
import { MODEL_IDS } from "../pricing/catalog";
import {
  INFERABLE_FIELDS,
  LIMITS,
  QUALITIES,
  TASKS,
  workloadLineSchema,
  type WorkloadLine,
} from "../workload";

const llmLineSchema = z.object({
  label: z.string().max(200),
  model_id: z.enum(MODEL_IDS as [string, ...string[]]),
  requests_per_month: z.number().finite().positive(),
  input_tokens: z.number().finite().positive(),
  output_tokens: z.number().finite().min(0),
  task: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  cached_prefix_pct: z.number().finite().min(0).max(100),
  batchable_pct: z.number().finite().min(0).max(100),
  inferred: z.array(z.enum(INFERABLE_FIELDS)),
});

export const llmOutputSchema = z.object({
  lines: z.array(llmLineSchema).min(1).max(LIMITS.maxLines),
  notes: z.string().max(600),
});

/** JSON Schema sent to the model (strict mode: every key required, no extras). */
export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "notes"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label",
          "model_id",
          "requests_per_month",
          "input_tokens",
          "output_tokens",
          "task",
          "quality",
          "cached_prefix_pct",
          "batchable_pct",
          "inferred",
        ],
        properties: {
          label: { type: "string" },
          model_id: { type: "string", enum: MODEL_IDS },
          requests_per_month: { type: "number" },
          input_tokens: { type: "number" },
          output_tokens: { type: "number" },
          task: { type: "string", enum: [...TASKS] },
          quality: { type: "string", enum: [...QUALITIES] },
          cached_prefix_pct: { type: "number" },
          batchable_pct: { type: "number" },
          inferred: { type: "array", items: { type: "string", enum: [...INFERABLE_FIELDS] } },
        },
      },
    },
    notes: { type: "string" },
  },
} as const;

export type IntakeParse =
  { ok: true; lines: WorkloadLine[]; notes: string } | { ok: false; error: string };

/** Parse and validate raw model text. Never throws. */
export function parseIntakeOutput(raw: string): IntakeParse {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Model did not return JSON" };
  }
  const parsed = llmOutputSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Schema mismatch" };
  }

  const lines: WorkloadLine[] = [];
  for (const [i, l] of parsed.data.lines.entries()) {
    // Numbers are rounded, then checked against the same limits as the manual form:
    // an absurd value fails the whole parse instead of being silently clamped.
    const line = workloadLineSchema.safeParse({
      id: `ai-${i + 1}`,
      label: l.label.trim().slice(0, LIMITS.maxLabel),
      modelId: l.model_id,
      requestsPerMonth: Math.round(l.requests_per_month),
      inputTokens: Math.round(l.input_tokens),
      outputTokens: Math.round(l.output_tokens),
      task: l.task,
      quality: l.quality,
      cachedPrefixPct: Math.round(l.cached_prefix_pct),
      batchablePct: Math.round(l.batchable_pct),
      alreadyCaching: false,
      alreadyBatching: false,
      inferred: [...new Set(l.inferred)],
    });
    if (!line.success) {
      return { ok: false, error: `Line ${i + 1}: ${line.error.issues[0]?.message ?? "invalid"}` };
    }
    lines.push(line.data);
  }
  return { ok: true, lines, notes: parsed.data.notes.trim() };
}
