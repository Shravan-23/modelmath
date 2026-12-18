/**
 * Abuse protection shared by the LLM endpoint and the lead form.
 * Counters live in Postgres so they hold across stateless server instances.
 */
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Hard ceiling on what the intake LLM may cost per UTC day. The brief allows $5. */
export const DAILY_LLM_CAP_USD = 4;

export const RATE_LIMITS = {
  intakeMinute: { limit: 4, windowSeconds: 60 },
  intakeDay: { limit: 20, windowSeconds: 86_400 },
  report: { limit: 40, windowSeconds: 3600 },
  lead: { limit: 6, windowSeconds: 3600 },
} as const;

/** One-way hash of the caller's IP, so raw addresses are never stored. */
export async function clientKey(): Promise<string> {
  const ip =
    getRequestHeader("cf-connecting-ip") ?? getRequestIP({ xForwardedFor: true }) ?? "unknown";
  const salt = process.env["SUPABASE_URL"] ?? "modelmath";
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/** True when the caller is still inside the limit. Fails closed if the counter is unreachable. */
export async function allow(bucket: keyof typeof RATE_LIMITS, key: string): Promise<boolean> {
  const { limit, windowSeconds } = RATE_LIMITS[bucket];
  const { data, error } = await supabaseAdmin.rpc("consume_rate_limit", {
    p_key: `${bucket}:${key}`,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit check failed", error.message);
    return false;
  }
  return data === true;
}

/** Reserve worst-case spend before calling the LLM. False = today's cap is used up. */
export async function reserveLlmBudget(amountUsd: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("reserve_llm_budget", {
    p_amount: amountUsd,
    p_cap: DAILY_LLM_CAP_USD,
  });
  if (error) {
    console.error("budget reserve failed", error.message);
    return false;
  }
  return data === true;
}

/** After the call, replace the reservation with what the call really cost. */
export async function settleLlmBudget(deltaUsd: number): Promise<void> {
  const { error } = await supabaseAdmin.rpc("settle_llm_budget", { p_delta: deltaUsd });
  if (error) console.error("budget settle failed", error.message);
}
