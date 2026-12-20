# Build log

> One entry per day for all six days, in this exact format. The reviewers compare it with `git log`, so write what really happened, including days off (`Hours worked: 0` and a one-line reason).

## Day 1 — 2026-12-15

**Hours worked:** 2
**Shipped today:** Read the assignment brief, mapped out the 6-provider model catalog, pricing sources (`PRICING_SOURCES.md`), and quality tiers (`MODEL_TIERS.md`), and drafted the GTM and unit-economics assumptions before writing application code.
**Learned:** Separating deterministic cost math from plain-English LLM intake is the cleanest way to keep recommendations auditable and cost-bounded.
**Stuck on:** DeepSeek and Groq pricing pages list fewer mid-tier chat models than OpenAI/Anthropic, requiring clear assumptions in `MODEL_TIERS.md`.
**Tomorrow:** Design the waterfall lever order and start scaffolding the app.

## Day 2 — 2026-12-16

**Hours worked:** 0
**Shipped today:** Day off — university/schedule commitments; no code committed.
**Learned:** —
**Stuck on:** —
**Tomorrow:** Finalize the cost-engine waterfall math and UI layout plan.

## Day 3 — 2026-12-17

**Hours worked:** 3
**Shipped today:** Worked locally on the cost-engine waterfall design (downgrade -> routing -> caching -> batch), workload schema limits, and UI wireframes (no git push yet; batched into the Dec 18 commit).
**Learned:** Caching savings must be calculated on the recommended model rather than the original model, otherwise savings are overstated.
**Stuck on:** Deciding the minimum threshold for recommending a model switch so the engine doesn't suggest migrating to save pennies.
**Tomorrow:** Scaffold the full TanStack Start app, implement the engine, and push to git.

## Day 4 — 2026-12-18

**Hours worked:** 6
**Shipped today:** Project scaffold (TanStack Start, TypeScript, Tailwind). Model catalog with 18 models from 6 providers and sourced prices. Deterministic cost engine with a downgrade, routing, caching, batch waterfall. Plain-English intake with strict JSON schema, zod validation and fallback to the manual form. Report storage, public `/r/:id` page, dynamic Open Graph PNG, lead capture, per-IP rate limits and a $4/day LLM budget cap. 15 automated tests, CI workflow, and first drafts of the required documents (pushed to git).
**Learned:** Keeping levers in a strict sequential waterfall makes "no double counting" easy to test and explain.
**Stuck on:** An early test for an already-efficient setup failed because the engine recommended switching models to save $0.16/month; fixed by requiring a switch to save at least 10% and $10/month (`MIN_SWITCH_USD`).
**Tomorrow:** Remove scaffold boilerplate, switch to a database that doesn't pause on idle, and test every route end-to-end.

Assumptions made today (no questions allowed during the week):

- DeepSeek's peak/off-peak pricing is modelled as a time-weighted average (peak is 35 of 168 hours).
- DeepSeek and Groq each list only two priced chat models, so they have no separate mid tier.
- Groq's Llama models are "Contact Sales", so the open-weight entries are GPT-OSS 120B and 20B on Groq.
- Caching is not applied to the batched share of traffic, because providers do not consistently stack the two discounts.
- Cache hit rate is 90% at 8,640+ requests a month and proportionally lower below that.
- "Must stay frontier" disables both downgrade and routing.
- Savings headline excludes Meterline's assumed 20%; it is shown separately.

## Day 5 — 2026-12-19

**Hours worked:** 4
**Shipped today:** Removed platform-specific gateway/config boilerplate and migrated Vite + TanStack Start to standard plugins. Switched the database layer from a paused Supabase project to Neon Postgres (`@neondatabase/serverless` over HTTP) with `DATABASE_URL`, applied `drizzle/migrations/0000_create_reports_leads_guards.sql` to the Neon `production` branch, and verified `/`, `/methodology`, `/r/:id`, `/api/public/og/:id`, rate limits, and budget functions end-to-end (batched locally to push with Day 6).
**Learned:** Free-tier Postgres that pauses after 7 days of inactivity breaks live links; Neon's scale-to-zero auto-wakes on HTTP requests without manual intervention.
**Stuck on:** `/r/:id` and `/api/public/og/:id` returned HTTP 500 against the paused database until migrated to Neon.
**Tomorrow:** Wire a working free-tier LLM key for plain-English intake, add Usage CSV import, set up free SMTP email, and deploy to Vercel.

## Day 6 — 2026-12-20

**Hours worked:** 5
**Shipped today:** Added Gemini (`gemini-3.5-flash-lite`) support alongside OpenAI in `intake.server.ts`. Built the OpenAI/Anthropic Usage CSV import bonus feature (`src/lib/csv-import.ts`) with 4 unit tests (31/31 passing). Replaced sandbox-restricted email delivery with standard SMTP via `nodemailer` (`SMTP_USER`/`SMTP_PASS`) so any recipient receives report links. Cleaned up unused files, updated `README.md`, deployed production to `https://modelmath.vercel.app`, and pushed the batched changes together.
**Learned:** Resend without a verified domain only sends to the account owner's email; `gemini-2.5-flash` returned 404 for new keys, requiring `gemini-3.5-flash-lite`.
**Stuck on:** `LIMITS.maxTokens` in the new CSV importer didn't exist on `LIMITS` (`maxInputTokens` / `maxOutputTokens`), causing `NaN` in one test until caught by `tsc --noEmit` and Vitest.
**Tomorrow:** Complete customer conversations, add screenshots/demo video to `README.md`, and submit.
