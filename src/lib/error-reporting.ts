export function reportClientError(
  error: unknown,
  context?: { boundary?: string; extra?: Record<string, unknown> },
): void {
  if (import.meta.env.DEV) {
    console.error("[ModelMath]", context?.boundary ?? "runtime", error, context?.extra);
  }
}
