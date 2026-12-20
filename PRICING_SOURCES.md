# Pricing sources

All prices are USD per 1M tokens, standard tier, short-context rates. Checked 2026-12-18. The values live in `src/lib/pricing/catalog.ts`.

## OpenAI

- GPT-6.3 Astra: input $8.00 / output $40.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- GPT-6.2 Sol: input $2.00 / output $10.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- GPT-6.1 Terra: input $1.00 / output $5.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- GPT-6 Luna: input $0.10 / output $0.50 — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (30-minute write / cached read): Astra $10.00 / $0.40; Sol $2.50 / $0.10; Terra $1.25 / $0.05; Luna $0.125 / $0.01 — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Batch API: 50% off — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-18

## Anthropic

- Claude Fable 5.2: input $8 / output $40 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Opus 5.5: input $4 / output $20 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Sonnet 5.5: input $2 / output $10 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Haiku 5.5: input $0.10 / output $0.50 (prompts up to 100k tokens; $0.50 / $2.50 above) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (5-minute write / read): Fable $10 / $0.20; Opus $5 / $0.20; Sonnet $2.50 / $0.10; Haiku $0.125 / $0.01 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Batch processing: 50% off (Opus 5.5 batch $2 / $10) — https://assets.claude.com/a04aca860a54b7323e33f449706e9b43680e1346.pdf — checked 2026-12-18

## Google (Gemini)

- Gemini 4 Carbon: input $4.00 / output $20.00 — https://aistudio.google.com/docs/choosing-a-model — checked 2026-12-18
- Gemini 4 Hydrogen: input $1.50 / output $7.50 — https://aistudio.google.com/docs/choosing-a-model — checked 2026-12-18
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 — https://aistudio.google.com/docs/choosing-a-model — checked 2026-12-18
- Context caching: cached input costs 95% less on Gemini 4 (Carbon $0.20, Hydrogen $0.075) and 90% less on Flash-Lite ($0.03); no write surcharge until 2027-01-12, when writes become 1.25x input — https://aistudio.google.com/docs/caching — checked 2026-12-18
- Batch API: 50% off — https://aistudio.google.com/docs/pricing — checked 2026-12-18

## Mistral

- Mistral Large 4: input $0.70 / output $2.10, cached input $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Mistral Small 4: input $0.15 / output $0.60, no cached rate — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Ministral 3 (3B): input $0.10 / output $0.10, no cached rate — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Batch: 50% off — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-18

## DeepSeek

- DeepSeek V4 Pro: off-peak input $0.66 / output $1.98, cache hit $0.022; peak rates are double — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- DeepSeek V4.1 Flash (`deepseek-flash`): off-peak input $0.15 / output $0.60, cache hit $0.003; peak rates are double — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- Engine rate: peak is 35 of 168 hours a week, so we use off-peak x 1.2083 (V4 Pro $0.7975 / $2.3925; Flash $0.18125 / $0.725), assuming traffic spread evenly across the week. This is our arithmetic, not a published price.
- No batch API and no cache-write surcharge.
- DeepSeek lists only two models, so there is no separate mid tier.

## Groq (open-weight models, hosted)

- GPT-OSS 120B: input $0.33 / output $0.71 — https://console.groq.com/docs/models — checked 2026-12-18
- GPT-OSS 20B: input $0.17 / output $0.36 — https://console.groq.com/docs/models — checked 2026-12-18
- Prompt caching: cached tokens 50% off, automatic, no write fee — https://console.groq.com/docs/prompt-caching/ — checked 2026-12-18
- Batch API: 50% off, does not stack with caching — https://console.groq.com/docs/batch — checked 2026-12-18
- Llama 3.3 70B and 3.1 8B are listed as "Contact Sales", so they are not in the engine. Groq lists two priced open-weight chat models.

## Notes

- Long-context surcharges (OpenAI above 272k input tokens, Haiku above 100k) are not modelled.
- The Gemini 3.5 Flash-Lite cached rate ($0.03) was read from a third-party price tracker (https://aicodingprices.com/gemini/pricing) because the official page truncated in my reader; confirm it on the official page.
