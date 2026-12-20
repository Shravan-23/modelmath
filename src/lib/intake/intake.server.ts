import { allow, clientKey, reserveLlmBudget, settleLlmBudget } from "../guard.server";
import type { WorkloadLine } from "../workload";
import { buildIntakePrompt } from "./prompt";
import { INTAKE_JSON_SCHEMA, parseIntakeOutput } from "./schema";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
/** Published list price ($ per 1M tokens) for gpt-4o-mini / gemini-2.5-flash, used for the daily spend cap. */
const PRICE_IN = 0.15;
const PRICE_OUT = 0.6;
const MAX_OUTPUT_TOKENS = 1500;
/** System prompt (~1,100 tokens) + longest allowed description (~500 tokens) with headroom. */
const WORST_CASE_INPUT_TOKENS = 2500;
const WORST_CASE_USD =
  (WORST_CASE_INPUT_TOKENS * PRICE_IN + MAX_OUTPUT_TOKENS * PRICE_OUT) / 1_000_000;

export type IntakeFailure = "disabled" | "rate_limited" | "budget" | "invalid" | "failed";

export type IntakeResult =
  | { ok: true; lines: WorkloadLine[]; notes: string }
  | { ok: false; reason: IntakeFailure; message: string };

const MESSAGES: Record<IntakeFailure, string> = {
  disabled: "AI intake is switched off right now. Fill in the form below instead.",
  rate_limited:
    "You've used AI intake a few times in a row. Fill in the form below, or try again in a minute.",
  budget: "AI intake has hit its daily budget. The form below works without it.",
  invalid: "We couldn't turn that into a workload reliably. Fill in the form below instead.",
  failed: "AI intake isn't responding. Fill in the form below instead.",
};

const fail = (reason: IntakeFailure): IntakeResult => ({
  ok: false,
  reason,
  message: MESSAGES[reason],
});

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

function resolveProvider(): { url: string; apiKey: string; model: string } | null {
  const geminiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (geminiKey) {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      apiKey: geminiKey,
      model: process.env["GEMINI_MODEL"] || DEFAULT_GEMINI_MODEL,
    };
  }
  const openaiKey = process.env["OPENAI_API_KEY"]?.trim();
  if (openaiKey) {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: openaiKey,
      model: process.env["OPENAI_MODEL"] || DEFAULT_OPENAI_MODEL,
    };
  }
  return null;
}

export async function runIntake(text: string): Promise<IntakeResult> {
  if (process.env["AI_INTAKE_DISABLED"] === "true") return fail("disabled");

  const provider = resolveProvider();
  if (!provider) return fail("disabled");

  const key = await clientKey();
  if (!(await allow("intakeMinute", key)) || !(await allow("intakeDay", key))) {
    return fail("rate_limited");
  }
  if (!(await reserveLlmBudget(WORST_CASE_USD))) return fail("budget");

  let raw = "";
  let actualUsd = WORST_CASE_USD;
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${provider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: "system", content: buildIntakePrompt() },
          { role: "user", content: `<description>\n${text}\n</description>` },
        ],
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "workload",
            strict: true,
            schema: INTAKE_JSON_SCHEMA,
          },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.error("intake call failed", response.status);
      return fail("failed");
    }

    const data = (await response.json()) as ChatCompletionResponse;
    raw = data.choices?.[0]?.message?.content ?? "";
    if (
      typeof data.usage?.prompt_tokens === "number" &&
      typeof data.usage?.completion_tokens === "number"
    ) {
      actualUsd =
        (data.usage.prompt_tokens * PRICE_IN + data.usage.completion_tokens * PRICE_OUT) /
        1_000_000;
    }
  } catch (error) {
    // Outcome unknown: the call may have been billed, so the reservation stays.
    const name = error instanceof Error ? error.name : "unknown_error";
    console.error("intake call failed", name);
    return fail("failed");
  }

  await settleLlmBudget(Math.min(actualUsd, WORST_CASE_USD) - WORST_CASE_USD);

  const parsed = parseIntakeOutput(raw);
  if (!parsed.ok) {
    console.error("intake output rejected", parsed.error);
    return fail("invalid");
  }
  return { ok: true, lines: parsed.lines, notes: parsed.notes };
}
