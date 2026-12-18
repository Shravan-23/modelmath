# Tests

Run everything: `bun run test` (Vitest). CI runs lint, type-check and tests on every push to `main`.

## `src/test/engine.test.ts` — cost engine (10 tests)

| Test | Covers |
| --- | --- |
| prices the current setup from published per-token rates | Current monthly cost equals requests x tokens x list price, worked by hand |
| never downgrades a line marked must stay frontier | Only tier-1 options offered; routing disabled |
| recommends a cheaper model that still meets the quality bar | Downgrade picks a model inside the allowed tier and lowers cost |
| does not double-count | The four lever savings sum to exactly current minus optimised, and none is negative |
| prices caching on the recommended model, not the one being replaced | Caching saving is smaller than the naive figure on the original model |
| claims no batch savings when nothing can wait, or the provider has no batch API | 0% batchable gives 0; DeepSeek has no batch discount |
| applies the batch discount only to the share that can wait | 50% off 40% of traffic is 20% of the bill |
| skips caching when the repeated prefix is under the provider minimum | 500-token prefix earns nothing |
| does not invent savings for an already-efficient setup | Verdict "efficient", savings exactly 0, no switch |
| shows Meterline as a flat 20% on top of the optimised spend | Meterline is outside the lever total; annual is 12x monthly |

## `src/test/intake-schema.test.ts` — validating LLM output (5 tests)

| Test | Covers |
| --- | --- |
| accepts well-formed output and keeps the inferred markers | Happy path; inferred flags survive |
| rejects text that is not JSON | Chatty or truncated model output |
| rejects a model id that is not in the catalog | Hallucinated or outdated model names |
| rejects out-of-range numbers instead of clamping them | Absurd tokens, negative volume, share over 100% |
| rejects missing fields, empty line lists and unknown inferred markers | Schema drift |

## `src/test/app-routing.test.tsx`

Template smoke test for the router.
