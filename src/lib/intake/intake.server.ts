import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { allow, clientKey, reserveLlmBudget, settleLlmBudget } from "../guard.server";
import type { WorkloadLine } from "../workload";
import { buildIntakePrompt } from "./prompt";
import { INTAKE_JSON_SCHEMA, parseIntakeOutput } from "./schema";

const INTAKE_MODEL = "openai/gpt-6-astra";
/** Published list price of the intake model, $ per 1M tokens, used for the spend cap. */
const PRICE_IN = 10;
const PRICE_OUT = 50;
const MAX_OUTPUT_TOKENS = 2000;
/** Prompt (~1,100 tokens) + longest allowed description (~500) with headroom. */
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

export async function runIntake(text: string): Promise<IntakeResult> {
  if (process.env["AI_INTAKE_DISABLED"] === "true") return fail("disabled");

  const key = await clientKey();
  if (!(await allow("intakeMinute", key)) || !(await allow("intakeDay", key))) {
    return fail("rate_limited");
  }
  if (!(await reserveLlmBudget(WORST_CASE_USD))) return fail("budget");

  let raw = "";
  let actualUsd = WORST_CASE_USD;
  try {
    const stream = await streamResponse({
      model: INTAKE_MODEL,
      instructions: buildIntakePrompt(),
      input: [{ role: "user", content: `<description>\n${text}\n</description>` }],
      max_output_tokens: MAX_OUTPUT_TOKENS,
      reasoning: { effort: "low" },
      text: {
        format: {
          type: "json_schema",
          name: "workload",
          strict: true,
          schema: INTAKE_JSON_SCHEMA,
        },
      },
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        raw += event.delta;
      } else if (event.type === "response.completed") {
        const usage = event.response.usage;
        if (usage) {
          actualUsd = (usage.input_tokens * PRICE_IN + usage.output_tokens * PRICE_OUT) / 1_000_000;
        }
      }
    }
  } catch (error) {
    // Outcome unknown: the call may have been billed, so the reservation stays.
    const code = error instanceof GatewayError ? error.code : "non_gateway";
    console.error("intake call failed", code);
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
