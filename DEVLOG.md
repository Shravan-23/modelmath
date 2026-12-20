# Development Log — ModelMath

A concise chronological log of engineering milestones, technical decisions, and verification runs for ModelMath (by Meterline). See `BUILD_LOG.md` for the daily hours and reflection format.

## 2026-12-15 — Problem Framing & Catalog Design

- Mapped the 6-provider, 18-model catalog across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (open-weight).
- Documented every per-token, prompt-caching, and batch rate with official URLs in `PRICING_SOURCES.md` and quality-tier placements in `MODEL_TIERS.md`.

## 2026-12-16 — Off Day

- No code changes.

## 2026-12-17 — Cost Engine & Schema Design

- Designed the sequential 4-lever waterfall (`downgrade -> routing -> caching -> batch`) so savings never double-count and always sum to `currentMonthly - optimisedMonthly`.
- Defined `workloadSchema` limits (`LIMITS`) and the `MIN_SWITCH_SAVING` (10%) + `MIN_SWITCH_USD` ($10/mo) threshold to avoid recommending trivial migrations.

## 2026-12-18 — Full-Stack MVP & Deterministic Tests

- Scaffolded the TanStack Start + TypeScript + Tailwind CSS v4 application (`/` calculator, `/methodology`, `/r/:id` SSR report, `/api/public/og/:id` PNG renderer).
- Implemented plain-English AI intake with strict `json_schema` output, Zod validation, `"AI guess"` badges, and automatic fallback to the manual form.
- Added What-If controls, conservative/expected/optimistic savings range, prioritized action plan, Markdown summary download, and initial Vitest coverage.

## 2026-12-19 — Neon Postgres Migration & End-to-End Verification

- Removed scaffold/platform-specific boilerplate and migrated Vite + TanStack Start to standard plugins.
- Replaced paused Supabase storage with Neon Postgres (`@neondatabase/serverless` over HTTP) using `DATABASE_URL` and applied `drizzle/migrations/0000_create_reports_leads_guards.sql`.
- Verified `/`, `/methodology`, `/r/:id`, `/api/public/og/:id`, `consume_rate_limit`, `reserve_llm_budget`, and `settle_llm_budget` end-to-end against Neon.

## 2026-12-20 — Gemini Intake, Usage CSV Import, SMTP & Vercel Production

- Wired `GEMINI_API_KEY` (`gemini-3.5-flash-lite`) with `OPENAI_API_KEY` fallback in `src/lib/intake/intake.server.ts`.
- Built deterministic OpenAI/Anthropic Usage CSV import (`src/lib/csv-import.ts`) with 4 unit tests (31/31 tests passing total).
- Replaced domain-locked email delivery with standard SMTP (`nodemailer`) so any visitor receives their report link.
- Deployed production to `https://modelmath.vercel.app`, updated `README.md` with screenshots and Loom demo link, fixed CI (`npm install` on `ubuntu-latest`), and verified green GitHub Actions.
