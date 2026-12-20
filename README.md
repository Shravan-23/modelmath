# ModelMath

ModelMath is a free, no-login LLM API cost optimizer built for engineers and founders who pay for LLM APIs. Visitors describe their workload in plain English, upload an OpenAI or Anthropic usage CSV, or use the structured form to see what they spend today, which cheaper models meet their quality bar, which pricing levers they are missing (downgrade, routing, prompt caching, batch), and their monthly and annual savings. It also serves as a lead-generation asset for Meterline, a fictional seller of committed-use LLM capacity and routing.

**Live URL:** https://modelmath.vercel.app  
**Demo video:** https://www.loom.com/share/31a7a8a4eac4431fb6a7e55585f11411

## Screenshots

### Landing page

![ModelMath landing page](docs/screenshots/01-landing-hero.jpg)

### Plain-English intake & CSV import

![Plain-English AI intake and CSV import](docs/screenshots/02-plain-english-intake.png)

### Reviewed workload form (with AI guess markers)

![Reviewed workload form](docs/screenshots/03-reviewed-workload-form.png)

### Cost report & prioritized action plan

![Cost report and action plan](docs/screenshots/04-results-and-action-plan.jpg)

### Savings waterfall & What-if controls

![Savings waterfall and What-if controls](docs/screenshots/05-waterfall-and-what-if.png)

### Methodology & sourced tiers

![Methodology page](docs/screenshots/06-methodology.png)

## Key Features

1. **Multi-Workload Input (6 Providers, 18 Models):** Supports OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (open-weight) across flagship, mid-tier, and small models. Tracks requests/month, input/output tokens, task type, quality bar (`frontier`, `good_enough`, `cheapest`), repeated prefix %, and batchable traffic %, with `localStorage` persistence.
2. **Plain-English AI Intake (with Strict Validation & Fallback):** Uses Gemini (`gemini-3.5-flash-lite`) or OpenAI (`gpt-4o-mini`) via strict `json_schema` output and Zod validation to pre-fill the form and mark inferred fields with `"AI guess"` badges before any cost is calculated. Falls back cleanly to the manual form if AI is disabled, rate-limited, or fails.
3. **OpenAI & Anthropic Usage CSV Import (Bonus):** Client-side deterministic parser (`src/lib/csv-import.ts`) that reads exported console usage CSVs, maps models, computes average input/output tokens and cached prefix percentages, scales partial-month exports to 30 days, and populates the form with zero LLM cost.
4. **Deterministic Cost Engine (No Double-Counting):** Applies levers in a strict waterfall (**Model Downgrade -> Routing -> Prompt Caching -> Batch Pricing**), plus a separate 20% Meterline committed-capacity estimate. Every price and tier traces to `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
5. **Interactive Results Page:** Displays headline monthly/annual savings, a lever-contribution waterfall chart, per-line breakdowns with top-3 model comparisons, conservative-to-optimistic savings range, interactive "What if?" controls, prioritized action plan, and Markdown summary download. Honest handling for >$1,000/mo (surfaces Meterline) and <$50/mo or already-efficient setups.
6. **Lead Capture, Transactional Email & Abuse Protection:** Email capture (only shown after results) stored in Neon Postgres (`leads` table) and delivered via standard SMTP (`src/lib/email.server.ts`) with a direct link to the report. Protected by per-IP Postgres rate limits and an atomic `$4/day` LLM spend cap.
7. **Shareable Public Report & Dynamic OG Image:** Each report has a unique `/r/:id` URL (with email and company stripped) and a dynamically generated 1200x630 PNG Open Graph image (`/api/public/og/:id`) plus Twitter/X card tags.

## Tech Stack

- **Frontend & SSR:** React 19, TypeScript, TanStack Start, TanStack Router, TanStack Query, Tailwind CSS v4, shadcn/ui primitives
- **Database:** Neon Postgres (`@neondatabase/serverless` HTTP driver + Drizzle SQL migrations)
- **AI Intake:** Google Gemini (`gemini-3.5-flash-lite`) or OpenAI (`gpt-4o-mini`) via server-only REST calls
- **Email:** Standard SMTP via `nodemailer` (`src/lib/email.server.ts` — works with Gmail App Password or any SMTP provider)
- **Testing & CI:** Vitest, Testing Library, ESLint, Prettier, GitHub Actions (`.github/workflows/ci.yml`)

## Quick start

```bash
npm install
npm run dev        # http://localhost:8080
npm run test       # 31 tests (cost engine, CSV import, intake schema, routing)
npm run lint       # ESLint + Prettier check
npm run typecheck  # TypeScript --noEmit
npm run build      # Production client + SSR + Nitro bundle
```

### Environment variables

Copy `.env.example` to `.env` and fill in your values:

| Variable             | Where                   | Purpose                                                                             |
| -------------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`       | server secret           | Neon Postgres pooled connection string for reports, leads, rate limits, and budget  |
| `GEMINI_API_KEY`     | server secret           | Google Gemini API key for plain-English intake (preferred free-tier option)         |
| `GEMINI_MODEL`       | server, optional        | Gemini model override (defaults to `gemini-3.5-flash-lite`)                         |
| `OPENAI_API_KEY`     | server secret, optional | OpenAI API key fallback when `GEMINI_API_KEY` is not set                            |
| `OPENAI_MODEL`       | server, optional        | OpenAI model override (defaults to `gpt-4o-mini`)                                   |
| `SMTP_USER`          | server secret, optional | SMTP username (e.g. your Gmail address for free delivery to any recipient)          |
| `SMTP_PASS`          | server secret, optional | SMTP password or 16-character Google App Password                                   |
| `SMTP_HOST`          | server, optional        | SMTP server host (defaults to `smtp.gmail.com`)                                     |
| `SMTP_PORT`          | server, optional        | SMTP server port (defaults to `465`)                                                |
| `SMTP_FROM`          | server, optional        | Custom sender address (defaults to `ModelMath <SMTP_USER>`)                         |
| `AI_INTAKE_DISABLED` | server, optional        | Set to `true` to disable AI intake; the manual form and CSV import continue working |

No secret is committed to the repo or shipped in the client bundle. All LLM, database, and email calls run strictly on the server.

### Deploy

1. Provision a Neon Postgres database and apply `drizzle/migrations/0000_create_reports_leads_guards.sql`.
2. Build with `npm run build` (outputs a production Nitro bundle in `.output/`).
3. Configure the environment variables above in your hosting provider (Vercel, Netlify, Cloudflare, Render, or Node server) and deploy.

## What is where

| Path                         | What                                                                                                                       |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/pricing/catalog.ts` | 18 models across 6 providers with sourced per-token, cache, and batch pricing (`PRICING_SOURCES.md`)                       |
| `src/lib/engine/`            | Deterministic cost engine, stated assumptions, What-If adjustments, savings range, action plan, and per-line explanations  |
| `src/lib/intake/`            | LLM system prompt, strict JSON schema, Zod validation, and Gemini/OpenAI server caller                                     |
| `src/lib/csv-import.ts`      | Deterministic OpenAI and Anthropic usage CSV parser                                                                        |
| `src/lib/db/`                | Server-only Neon Postgres client (`@neondatabase/serverless`)                                                              |
| `src/lib/email.server.ts`    | Standard SMTP transactional email sender (`nodemailer`) for report links                                                   |
| `src/lib/guard.server.ts`    | Postgres-backed per-IP rate limits and atomic `$4/day` LLM spend cap                                                       |
| `src/lib/og/png.server.ts`   | Dependency-free 1200x630 Open Graph PNG renderer                                                                           |
| `src/components/calculator/` | Plain-English intake, CSV upload, sample loaders, and multi-line workload editor                                           |
| `src/components/report/`     | Report sections: action plan, savings range, What if?, waterfall, line cards, lead form, summary download                  |
| `src/routes/`                | Landing page (`/`), shareable report (`/r/$id`), methodology (`/methodology`), and dynamic OG image (`/api/public/og/$id`) |
| `src/test/`                  | 31 automated tests across 5 suites (see `TESTS.md`)                                                                        |

## Decisions

1. **Levers are a waterfall, not independent estimates.** Downgrade, then routing, then caching, then batch, each measured on what the previous step left. It makes "no double counting" a property of the code (the four savings sum to current minus optimised, and a test asserts it) at the cost of the order mattering: caching looks smaller than it would if it were priced on the original model. That smaller number is the honest one.
2. **"Must stay frontier" is never overridden.** The engine could argue a Strong-tier model is "frontier enough" for classification. It doesn't: trust matters more than a bigger headline number, and a user who typed that requirement has a reason.
3. **A switch must save 10% and $10 a month.** Without the floor the tool recommends migrations to save cents, which no engineer would do and which makes the report look naive.
4. **The share image is drawn pixel by pixel in plain TypeScript.** The usual route (Satori plus a WASM rasteriser) needs fonts and WASM on an edge runtime. A dot-matrix renderer is about 200 lines, has no dependencies, cannot fail on a font fetch, and suits a product about metering. The trade-off is a fixed visual style.
5. **Rate limits and the spend cap live in Neon Postgres.** Serverless runtimes are stateless, so in-memory counters would not hold. Atomic SQL functions (`consume_rate_limit`, `reserve_llm_budget`, `settle_llm_budget`) cost one round trip per request but make the `$4/day` cap a hard guarantee rather than best effort.

## Known gaps

- Additional bonus items (live prompt spot-check, automated price-change alert cron, and embeddable `<script>` widget) are not built.
