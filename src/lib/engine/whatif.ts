/**
 * "What if?" adjustments. Pure and deterministic: they rewrite the workload the user
 * entered and hand it back to the same engine, so a what-if number is computed exactly
 * like a report number.
 */
import { LIMITS, type Quality, type Workload } from "../workload";

export interface WhatIf {
  /** Multiplies every line's monthly requests. 1 = as entered. */
  trafficMultiplier: number;
  /** Overrides every line's quality bar; null = as entered. */
  quality: Quality | null;
  /** Overrides every line's share that can wait for batch (0-100); null = as entered. */
  batchablePct: number | null;
  /** Overrides every line's repeated-prefix share (0-100); null = as entered. */
  cachedPrefixPct: number | null;
}

export const NO_CHANGE: WhatIf = {
  trafficMultiplier: 1,
  quality: null,
  batchablePct: null,
  cachedPrefixPct: null,
};

export const TRAFFIC_RANGE = { min: 0.25, max: 5, step: 0.25 } as const;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function isUnchanged(w: WhatIf): boolean {
  return (
    w.trafficMultiplier === 1 &&
    w.quality === null &&
    w.batchablePct === null &&
    w.cachedPrefixPct === null
  );
}

export function applyWhatIf(workload: Workload, w: WhatIf): Workload {
  const multiplier = clamp(w.trafficMultiplier, TRAFFIC_RANGE.min, TRAFFIC_RANGE.max);
  return {
    lines: workload.lines.map((line) => ({
      ...line,
      requestsPerMonth: clamp(
        Math.round(line.requestsPerMonth * multiplier),
        1,
        LIMITS.maxRequests,
      ),
      quality: w.quality ?? line.quality,
      batchablePct: w.batchablePct === null ? line.batchablePct : clamp(w.batchablePct, 0, 100),
      cachedPrefixPct:
        w.cachedPrefixPct === null ? line.cachedPrefixPct : clamp(w.cachedPrefixPct, 0, 100),
    })),
  };
}

/** Request-weighted average of a 0-100 field, used to place a slider that is "as entered". */
export function weightedPct(workload: Workload, field: "batchablePct" | "cachedPrefixPct"): number {
  const total = workload.lines.reduce((t, l) => t + l.requestsPerMonth, 0);
  if (total <= 0) return 0;
  return workload.lines.reduce((t, l) => t + l[field] * l.requestsPerMonth, 0) / total;
}
