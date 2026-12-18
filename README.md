# ModelMath

ModelMath is a free LLM cost optimizer for engineers and founders who pay for LLM APIs. You describe your workload (in plain English or a form), and it shows what you spend today, which cheaper models meet your quality bar, which pricing levers you are missing (caching, batch, routing), and your monthly and annual savings. It is a lead-generation asset for Meterline, a fictional seller of committed-use LLM capacity.

**Live URL:** _add your deployed URL here_
**Demo video:** _add your video link here_

## Screenshots

_Add at least three: the landing page, the reviewed workload form, and a results page._

## Quick start

```bash
bun install
bun run dev        # http://localhost:8080
bun run test       # 15 tests on the cost engine and LLM-output validation
bun run lint
bun run typecheck
```

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env` (public) | Backend address for the browser bundle |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | server secret | Server-only database access for reports, leads and counters |
| `LOVABLE_API_KEY` | server secret | Key for the AI gateway used by plain-English intake |
| `AI_INTAKE_DISABLED` | server, optional | Set to `true` to switch the LLM off; the manual form keeps working |

No secret is in the repo or the client bundle. The LLM is only called from a server function.

### Deploy

The app is a TanStack Start project that builds to a Cloudflare Workers bundle (`bun run build`). Apply `drizzle/migrations/` to a Postgres database, set the variables above, and deploy.

## What is where

| Path | What |
| --- | --- |
| `src/lib/pricing/catalog.ts` | Every model and price (sources in `PRICING_SOURCES.md`) |
| `src/lib/engine/` | Deterministic cost engine, its stated assumptions, what-if adjustments, savings range, action plan and per-line explanations |
| `src/lib/intake/` | LLM prompt, output schema and validation |
| `src/lib/guard.server.ts` | Rate limits and the daily LLM spend cap |
| `src/lib/og/png.server.ts` | Dependency-free Open Graph image renderer |
| `src/components/report/` | Report sections: action plan, savings range, What if?, waterfall, line cards, summary download |
| `src/routes/` | Landing page, `/r/$id` report, `/methodology`, OG image route |
| `src/test/` | Automated tests (see `TESTS.md`) |

## Decisions

1. **Levers are a waterfall, not independent estimates.** Downgrade, then routing, then caching, then batch, each measured on what the previous step left. It makes "no double counting" a property of the code (the four savings sum to current minus optimised, and a test asserts it) at the cost of the order mattering: caching looks smaller than it would if it were priced on the original model. That smaller number is the honest one.
2. **"Must stay frontier" is never overridden.** The engine could argue a Strong-tier model is "frontier enough" for classification. It doesn't: trust matters more than a bigger headline number, and a user who typed that requirement has a reason.
3. **A switch must save 10% and $10 a month.** Without the floor the tool recommends migrations to save cents, which no engineer would do and which makes the report look naive.
4. **The share image is drawn pixel by pixel in plain TypeScript.** The usual route (Satori plus a WASM rasteriser) needs fonts and WASM on an edge runtime. A dot-matrix renderer is about 200 lines, has no dependencies, cannot fail on a font fetch, and suits a product about metering. The trade-off is a fixed visual style.
5. **Rate limits and the spend cap live in Postgres.** The runtime is stateless, so in-memory counters would not hold. Atomic SQL functions cost a round trip per request but make the $4/day cap a hard guarantee rather than a best effort.

## Known gaps

- The report email is not sent yet: it needs a verified sending domain (see `ARCHITECTURE.md`).
- Bonus features (spot-check, CSV import, alerts, widget) are not built.
