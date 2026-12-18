import type { Tier } from "../pricing/catalog";
import type { Quality, TaskType } from "../workload";

/**
 * Lowest quality tier (highest number) we will recommend for a task and requirement.
 * "frontier" always means tier 1: we never talk a user out of an explicit choice.
 * Sources and judgment calls are in MODEL_TIERS.md.
 */
export const MAX_TIER: Record<TaskType, Record<Quality, Tier>> = {
  classification: { frontier: 1, good_enough: 3, cheapest: 4 },
  summarisation: { frontier: 1, good_enough: 3, cheapest: 4 },
  chat: { frontier: 1, good_enough: 2, cheapest: 3 },
  rag: { frontier: 1, good_enough: 2, cheapest: 3 },
  code: { frontier: 1, good_enough: 2, cheapest: 3 },
  // Errors compound over steps, so even "cheapest that works" stays on a Strong model.
  agentic: { frontier: 1, good_enough: 2, cheapest: 2 },
};

/**
 * Share of requests we assume a router can send to a smaller model.
 * Conservative versus RouteLLM (arXiv:2406.18665), which kept 95% of top-model quality
 * while sending well over half of traffic to the weaker model on general chat.
 */
export const ROUTE_SHARE: Record<TaskType, number> = {
  classification: 0.5,
  chat: 0.4,
  summarisation: 0.3,
  rag: 0.3,
  code: 0.25,
  agentic: 0.2,
};

/** Share of requests that find a warm cache once traffic is steady. */
export const CACHE_HIT_RATE = 0.9;
/** A 5-minute cache stays warm at roughly one request per 5 minutes: 8,640 a month. */
export const WARM_CACHE_REQUESTS = 8640;
/** Do not recommend a model switch for less than this share of the line's cost. */
export const MIN_SWITCH_SAVING = 0.1;
/** ...nor for less than this many dollars a month: a migration costs engineer time. */
export const MIN_SWITCH_USD = 10;
/** Do not recommend routing for less than this share of the line's cost. */
export const MIN_ROUTE_SAVING = 0.02;
/** Meterline committed-capacity discount off list price (stated assumption in the brief). */
export const METERLINE_DISCOUNT = 0.2;

export const HIGH_SAVINGS_USD = 1000;
export const LOW_SAVINGS_USD = 50;

/** A router never gets everything: cap the share any scenario may send to the smaller model. */
export const MAX_ROUTE_SHARE = 0.8;

/**
 * The two inputs to the savings that are guesses about the future rather than prices:
 * how often a new prompt cache is hit, and how much traffic a router can hand down.
 * "expected" is what every headline number uses. The other two are stated what-ifs,
 * not statistical confidence bounds.
 */
export interface EngineParams {
  /** Share of requests that find a warm cache once traffic is steady. */
  cacheHitRate: number;
  /** Multiplier on ROUTE_SHARE for every task. */
  routeShareScale: number;
}

export const SCENARIO_PARAMS = {
  conservative: { cacheHitRate: 0.6, routeShareScale: 0.5 },
  expected: { cacheHitRate: CACHE_HIT_RATE, routeShareScale: 1 },
  optimistic: { cacheHitRate: 0.95, routeShareScale: 1.25 },
} as const satisfies Record<string, EngineParams>;
