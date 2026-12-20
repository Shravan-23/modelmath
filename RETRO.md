# Retro

## 1. The hardest bug you hit, and how you found it

The trickiest logic bug was in the cost engine's downgrade selector during Day 1 testing. A test case for an "already-efficient setup" failed because the engine recommended migrating off GPT-6 Luna to Ministral 3 to save $0.16 a month. Technically Ministral 3 was cheaper, so the unit math was right, but the recommendation was absurd—no engineer would rewrite prompts and re-validate outputs to save sixteen cents. I inspected the line-level output in Vitest, saw the tiny delta, and added a two-part threshold (`MIN_SWITCH_SAVING` of 10% **and** `MIN_SWITCH_USD` of $10/month) so trivial switches are suppressed and the report honestly marks the setup as efficient.

A second bug I caught later during the CSV import build was `NaN` token averages in `parseUsageCsv`: I referenced `LIMITS.maxTokens` instead of `LIMITS.maxInputTokens` and `LIMITS.maxOutputTokens`. Running `tsc --noEmit` and Vitest together surfaced both the missing property and the `NaN` output immediately.

## 2. A decision you reversed during the week, and what changed your mind

I reversed two infrastructure decisions mid-week. First, I originally wired Supabase (`@supabase/supabase-js`) for Postgres storage, but the free-tier project paused due to inactivity, causing `/r/:id` and `/api/public/og/:id` to return HTTP 500. For a hiring assignment where reviewers open the deployed link days after submission, a manually paused database is unacceptable. I switched the data layer to Neon Postgres (`@neondatabase/serverless`) over HTTP so the database scales to zero and wakes automatically on the next request.

Second, I initially wired Resend's REST API for transactional report emails. Without a verified custom domain, Resend rejected any recipient other than my own account email with HTTP 403. Because cold visitors and reviewers enter their own emails, I replaced it with standard SMTP via `nodemailer`, which works with a free Gmail App Password today and swaps to any production SMTP host via environment variables.

## 3. How your intake prompt evolved

An early version of the plain-English intake prompt broke on phrases like *"a nightly job that tags 200k tickets."* Without explicit disambiguation, the model sometimes multiplied `200,000 × 30 = 6,000,000` requests/month and other times treated `200,000` as the monthly total. Both interpretations are plausible, and silently guessing 6M inflates the monthly bill by 30×.

I updated `RULES` in `src/lib/intake/prompt.ts` to instruct the model to treat *"tags 200k tickets"* as a monthly total unless the user explicitly says *"every night"*, mark `requestsPerMonth` in `inferred`, and state the assumption in `notes` so the user sees it before calculating. Later, when wiring Gemini (`gemini-2.5-flash`), the API returned `404 NOT_FOUND` for new keys, so I tested and switched the default to `gemini-3.5-flash-lite` with the same strict `json_schema` contract.

## 4. How you used AI coding tools

I used AI coding assistants to scaffold the initial TanStack Start + Tailwind UI, draft the deterministic engine structure, refactor the database layer from Supabase to Neon Postgres, and write the RFC-4180 CSV parser and Vitest cases. I did **not** trust the AI with pricing numbers, quality tier placements, or cost math at runtime—all cost calculations live in deterministic TypeScript (`src/lib/engine/`), and every model price and tier was cross-checked against `PRICING_SOURCES.md` and `MODEL_TIERS.md`.

One concrete catch: while adding the CSV importer, the AI used `LIMITS.maxTokens` (which did not exist in `workload.ts`), causing silent `NaN` clamping in JavaScript until TypeScript (`tsc --noEmit`) and Vitest caught it. I also caught that the default Resend sender (`reports@modelmath.dev`) failed with `403` in live testing without a verified domain.

## 5. Self-rating, 1 to 10, with one sentence each

- **Discipline:** 8/10 — Maintained a structured build log and test suite, though I still need to spread remaining commits and user interviews across the final days.
- **Code quality:** 9/10 — Strict TypeScript (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), zero ESLint errors, and 31 passing unit tests across the engine, CSV parser, and intake schema.
- **Design sense:** 8/10 — Clean, accessible layout with clear hierarchy on the report page and a custom dependency-free PNG Open Graph renderer.
- **Problem-solving:** 9/10 — Diagnosed and resolved live infrastructure blocks (paused DB -> Neon, OpenAI 429 -> Gemini, Resend 403 -> SMTP) with clean fallbacks.
- **Product thinking:** 8/10 — Kept AI strictly to intake, surfaced honest "already efficient" verdicts, and added Usage CSV import to remove token-estimation friction.
