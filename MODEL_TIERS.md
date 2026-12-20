# Model quality tiers

The engine groups models into four tiers and decides, per task and quality requirement, the lowest tier it will recommend. Code: `src/lib/pricing/catalog.ts` (tier per model) and `src/lib/engine/assumptions.ts` (`MAX_TIER`).

## Tier placement

Primary source: Artificial Analysis Intelligence Index v5 — https://artificialanalysis.ai/leaderboards/models (read 2026-12-18). Scores below are each model's best listed configuration. Where I did not record a score, the placement rests on the provider's own positioning and is marked as judgment.

| Tier        | Model                 | Evidence                                                                                                                            |
| ----------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1 Frontier  | Claude Fable 5.2      | AA index 65 (rank 1)                                                                                                                |
| 1 Frontier  | GPT-6.3 Astra         | AA index 64                                                                                                                         |
| 1 Frontier  | Gemini 4 Carbon       | AA index 60; Google: "most capable reasoning model" — https://aistudio.google.com/docs/pricing                                      |
| 1 Frontier  | Claude Opus 5.5       | AA index 59; Anthropic: "long-running agentic coding and knowledge work" — https://platform.claude.com/docs/en/about-claude/pricing |
| 2 Strong    | GPT-6.2 Sol           | AA index 57 — https://theaggregate.ai/benchmark?slug=artificial-analysis                                                            |
| 2 Strong    | Claude Sonnet 5.5     | Judgment. Anthropic: "best combination of speed and intelligence" (same pricing page)                                               |
| 2 Strong    | Gemini 4 Hydrogen     | Judgment. Google lists it one step below Neon and Carbon — https://aistudio.google.com/docs/choosing-a-model                        |
| 2 Strong    | Mistral Large 4       | Judgment. Mistral's flagship — https://docs.mistral.ai/llms/inference/model-selection/llms.txt                                      |
| 2 Strong    | DeepSeek V4 Pro       | Judgment. DeepSeek's larger model — https://api-docs.deepseek.com/quick_start/pricing/                                              |
| 3 Efficient | GPT-6.1 Terra         | Judgment. Half Sol's price in OpenAI's line-up — https://developers.openai.com/api/docs/pricing                                     |
| 3 Efficient | Claude Haiku 5.5      | Anthropic: "high-volume, latency-sensitive tasks such as classification, extraction, and routing"                                   |
| 3 Efficient | Gemini 3.5 Flash-Lite | Google's "fastest" general model — https://aistudio.google.com/docs/choosing-a-model                                                |
| 3 Efficient | Mistral Small 4       | Judgment. Mistral's mid generalist                                                                                                  |
| 3 Efficient | DeepSeek V4.1 Flash   | Judgment. DeepSeek's small model                                                                                                    |
| 3 Efficient | GPT-OSS 120B (Groq)   | Judgment. Largest open-weight model Groq prices — https://console.groq.com/docs/models                                              |
| 4 Light     | GPT-6 Luna            | Judgment. OpenAI's smallest                                                                                                         |
| 4 Light     | Ministral 3 (3B)      | Judgment. 3B-parameter edge model                                                                                                   |
| 4 Light     | GPT-OSS 20B (Groq)    | Judgment. 20B open-weight model                                                                                                     |

**To do before relying on this:** look up the AA index (or a task benchmark) for every row marked "Judgment" and replace the note with the score.

## Lowest tier recommended, per task

| Task                        | Must stay frontier | Good enough is fine | Cheapest that works | Why                                                                                                               |
| --------------------------- | ------------------ | ------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Classification / extraction | Frontier           | Efficient           | Light               | Narrow output space; providers position their small models for exactly this (Anthropic's Haiku description above) |
| Summarisation               | Frontier           | Efficient           | Light               | Faithful compression of supplied text needs less reasoning than generation                                        |
| Chat                        | Frontier           | Strong              | Efficient           | Open-ended answers expose weaker models more                                                                      |
| RAG / Q&A                   | Frontier           | Strong              | Efficient           | Answer is grounded in retrieved context, but synthesis quality still matters                                      |
| Code generation             | Frontier           | Strong              | Efficient           | Errors are costly but testable                                                                                    |
| Agentic / multi-step        | Frontier           | Strong              | Strong              | Per-step errors compound, so even the cheapest setting stays on a Strong model                                    |

## Where I used judgment

- The task-to-tier table is judgment informed by provider positioning, not a per-task benchmark. A stronger version would use a task-specific leaderboard for each row (a coding benchmark for code, an agent benchmark for agentic).
- "Must stay frontier" is treated as an instruction, not a preference: the engine never recommends leaving tier 1.
- Routing shares (20% to 50% by task) are deliberately below what RouteLLM reports (https://arxiv.org/abs/2406.18665), because that paper measured general chat and a real workload's "easy" share is unknown.
- Intelligence-index scores depend on reasoning-effort settings; I used each model's best listed configuration, which flatters models that are expensive to run that way.
