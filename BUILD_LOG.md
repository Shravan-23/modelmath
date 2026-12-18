# Build log

> One entry per day for all six days, in this exact format. The reviewers compare it with `git log`, so write what really happened, including days off (`Hours worked: 0` and a one-line reason). Only "Shipped today" for Day 1 is pre-filled, from the actual work in this repo; the rest is yours.

## Day 1 — 2026-12-18
**Hours worked:** _fill in_
**Shipped today:** Project scaffold (TanStack Start, TypeScript, Tailwind). Model catalog with 18 models from 6 providers and sourced prices. Deterministic cost engine with a downgrade, routing, caching, batch waterfall. Plain-English intake with strict JSON schema, zod validation and fallback to the manual form. Report storage, public `/r/:id` page, dynamic Open Graph PNG, lead capture, per-IP rate limits and a $4/day LLM budget cap. 15 automated tests, CI workflow, first drafts of the required documents.
**Learned:** _fill in_
**Stuck on:** _fill in_
**Tomorrow:** _fill in_

Assumptions made today (no questions allowed during the week):
- DeepSeek's peak/off-peak pricing is modelled as a time-weighted average (peak is 35 of 168 hours).
- DeepSeek and Groq each list only two priced chat models, so they have no separate mid tier.
- Groq's Llama models are "Contact Sales", so the open-weight entries are GPT-OSS 120B and 20B on Groq.
- Caching is not applied to the batched share of traffic, because providers do not consistently stack the two discounts.
- Cache hit rate is 90% at 8,640+ requests a month and proportionally lower below that.
- "Must stay frontier" disables both downgrade and routing.
- Savings headline excludes Meterline's assumed 20%; it is shown separately.

## Day 2 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 3 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 4 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 5 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 6 — YYYY-MM-DD
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**
