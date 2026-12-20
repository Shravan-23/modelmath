# Tests

Run everything: `npm run test` (Vitest). CI runs lint, type-check, tests, and build on every push to `main`.

## `src/test/engine.test.ts` — cost engine (10 tests)

| Test                                                                            | Covers                                                                              |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| prices the current setup from published per-token rates                         | Current monthly cost equals requests x tokens x list price, worked by hand          |
| never downgrades a line marked must stay frontier                               | Only tier-1 options offered; routing disabled                                       |
| recommends a cheaper model that still meets the quality bar                     | Downgrade picks a model inside the allowed tier and lowers cost                     |
| does not double-count                                                           | The four lever savings sum to exactly current minus optimised, and none is negative |
| prices caching on the recommended model, not the one being replaced             | Caching saving is smaller than the naive figure on the original model               |
| claims no batch savings when nothing can wait, or the provider has no batch API | 0% batchable gives 0; DeepSeek has no batch discount                                |
| applies the batch discount only to the share that can wait                      | 50% off 40% of traffic is 20% of the bill                                           |
| skips caching when the repeated prefix is under the provider minimum            | 500-token prefix earns nothing                                                      |
| does not invent savings for an already-efficient setup                          | Verdict "efficient", savings exactly 0, no switch                                   |
| shows Meterline as a flat 20% on top of the optimised spend                     | Meterline is outside the lever total; annual is 12x monthly                         |

## `src/test/standout.test.ts` — what-ifs, savings range, action plan, explanations (11 tests)

| Test                                                                          | Covers                                              |
| ----------------------------------------------------------------------------- | --------------------------------------------------- |
| changes nothing when no control is moved                                      | A neutral what-if returns the workload unchanged    |
| doubling traffic doubles today's spend exactly                                | Traffic multiplier is applied to requests only      |
| forcing frontier quality keeps every line on a frontier model with no routing | Quality override reaches the engine; savings shrink |
| keeps out-of-range controls inside the limits the form accepts                | Adjusted workload still passes the workload schema  |
| orders conservative <= expected <= optimistic                                 | Range holds on every sample workload                |
| moves when the saving depends on caching or routing forecasts                 | Scenarios change the result where they should       |
| does not move when the saving is batch pricing only                           | Scenarios leave price-only savings alone            |
| never re-prices a cache the user already runs                                 | Existing caching is a fact, not a forecast          |
| lists every lever that saves money, biggest first, adding up to the total     | Action plan is ordered and sums to total savings    |
| has no actions for an already-efficient setup                                 | No invented to-dos                                  |
| separates arithmetic from assumptions and links the price source              | Explanation content and https source links          |

## `src/test/intake-schema.test.ts` — validating LLM output (5 tests)

| Test                                                                  | Covers                                          |
| --------------------------------------------------------------------- | ----------------------------------------------- |
| accepts well-formed output and keeps the inferred markers             | Happy path; inferred flags survive              |
| rejects text that is not JSON                                         | Chatty or truncated model output                |
| rejects a model id that is not in the catalog                         | Hallucinated or outdated model names            |
| rejects out-of-range numbers instead of clamping them                 | Absurd tokens, negative volume, share over 100% |
| rejects missing fields, empty line lists and unknown inferred markers | Schema drift                                    |

## `src/test/csv-import.test.ts` — OpenAI / Anthropic usage CSV import (4 tests)

| Test                                                      | Covers                                                     |
| --------------------------------------------------------- | ---------------------------------------------------------- |
| imports an OpenAI-style usage CSV and aggregates by model | Model alias mapping, multi-day scaling, average token math |
| imports an Anthropic-style CSV with cache read tokens     | Cache prefix percentage calculation and inferred markers   |
| rejects CSVs missing required model or token columns      | Header validation                                          |
| rejects empty or header-only CSVs                         | Empty input guard                                          |

## `src/test/csv-import.test.ts` — OpenAI / Anthropic usage CSV import (4 tests)

| Test                                                      | Covers                                                     |
| --------------------------------------------------------- | ---------------------------------------------------------- |
| imports an OpenAI-style usage CSV and aggregates by model | Model alias mapping, multi-day scaling, average token math |
| imports an Anthropic-style CSV with cache read tokens     | Cache prefix percentage calculation and inferred markers   |
| rejects CSVs missing required model or token columns      | Header validation                                          |
| rejects empty or header-only CSVs                         | Empty input guard                                          |

## `src/test/app-routing.test.tsx`

Template smoke test for the router.
