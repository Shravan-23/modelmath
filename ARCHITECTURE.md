# Architecture

## System diagram

```mermaid
flowchart TD
  V[Visitor browser] -->|plain-English text| PF[parseWorkloadText server fn]
  PF --> G1{rate limit + daily budget}
  G1 -->|blocked| FB[fallback message, manual form]
  G1 -->|ok| LLM[OpenAI API, strict JSON schema]
  LLM --> VAL[zod validation of model output]
  VAL -->|invalid| FB
  VAL -->|lines + inferred flags| FORM[Review form, persisted in localStorage]
  V -->|manual entry| FORM
  FORM -->|Show my savings| CR[createReportFn server fn]
  CR --> ENG[Deterministic cost engine]
  ENG --> DB[(Postgres: reports)]
  DB --> RP["/r/:id public report (SSR)"]
  RP --> OG["/api/public/og/:id PNG"]
  RP -->|email, after results| LEAD[saveLeadFn] --> DB2[(Postgres: leads, never joined into the public page)]
  G1 -.-> CNT[(rate_limits, llm_budget)]
```

## Data flow: plain-English input to report

1. The visitor types up to 1,500 characters. The server function validates length, hashes the caller's IP, checks two rate limits (4/minute, 20/day) and reserves the worst-case cost of one call against today's budget.
2. The LLM is called once with a system prompt containing the model catalog and a strict JSON schema (`PROMPTS.md`). The user text is wrapped in tags and declared to be data.
3. The raw output is parsed and validated with zod against the same limits as the manual form. Unknown model ids, out-of-range numbers or missing fields reject the whole response; nothing is clamped silently.
4. Valid lines replace the form. Fields the model guessed carry an "AI guess" badge that clears when the user edits them. No cost exists yet.
5. "Show my savings" sends the reviewed lines to `createReportFn`, which re-validates them, runs `analyseWorkload`, stores workload and result as JSON, and returns a 10-character id.
6. `/r/:id` server-renders the stored result with per-report Open Graph tags. The OG image route draws a PNG from the same stored numbers.
7. Lead data goes to a separate table the public loader never reads.

## Why this stack

- **React + TanStack Start (TypeScript):** SSR is needed for link previews (crawlers do not run JavaScript), and type-safe server functions let the browser call the engine and database without a hand-written API layer. React because the form is highly interactive.
- **Tailwind v4 with semantic tokens:** one file defines the palette; components never hard-code colours.
- **Neon Postgres (`@neondatabase/serverless`):** reports are small JSON documents and the counters need atomic increments, which SQL does well. Neon scales to zero when idle and wakes automatically over HTTP, with all queries running server-side.
- **No chart library:** the waterfall is CSS. It keeps the report page small for Lighthouse and makes every value real text for screen readers.

## Keeping LLM cost and latency bounded

- Input is capped at 1,500 characters and output at 2,000 tokens, with low reasoning effort.
- Worst-case cost per call (~$0.0013 at `gpt-4o-mini` list price) is reserved in `llm_budget` before the call, and settled to actual usage afterwards. If the call's outcome is unknown, the reservation stays.
- The cap is $4 per UTC day, under the $5 limit. When it is hit, the endpoint returns a "budget" result and the UI says AI intake is unavailable and points to the form.
- Per-IP limits: 4 calls a minute and 20 a day. Counters fail closed.
- The form is usable the whole time; intake is never on the critical path.
- The intake model is one constant (`INTAKE_MODEL`). A small model would be cheaper and would be my next change; the default was kept for extraction reliability during the build.

## At 10,000 reports a day

- Reports are immutable, so `/r/:id` and its image can be cached at the edge indefinitely.
- Rate-limit rows would move to a key-value store with TTLs; Postgres upserts on every request would become the hot spot.
- LLM intake would get a small model plus a cache keyed on the normalised description.
- Lead writes would go through a queue so a CRM outage cannot lose them.
- Price updates would be versioned rows instead of a source file, so old reports can be re-run and compared (which also enables price-change alerts).

## Email

Lead capture stores to the database and triggers a transactional email via standard SMTP (`src/lib/email.server.ts` using `nodemailer`) with a direct link to `/r/:id`. It defaults to Gmail SMTP and works with any SMTP provider (SES, Postmark, Resend SMTP) via env vars. If `SMTP_USER` / `SMTP_PASS` are unset in local development, the send is skipped without blocking lead capture.
