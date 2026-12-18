# Go-to-market

> Draft. Rewrite in your own words and adjust after your customer conversations.

## The exact target user

A **staff or lead engineer (or founding engineer / CTO) at a Series A–B SaaS company, 20–150 people, that shipped an LLM feature 6–18 months ago** and now spends $5k–$80k a month on LLM APIs. They own the bill in practice, nobody owns it on paper, and they picked the model at launch.

Not the target: hobbyists (no budget), and companies above ~$250k/month (they already have a negotiated enterprise contract and a platform team).

## The moment they need it

Something just made the bill visible:

- Finance or the CEO forwarded the invoice with "why did this double?"
- A provider announced a new model generation or a price change, and they wonder if they are on the wrong one.
- They are about to launch a second LLM feature and need to forecast cost.
- Gross margin came up in a board deck or fundraise prep.

What they search or ask: "GPT vs Claude pricing calculator", "LLM cost comparison", "is prompt caching worth it", "batch API savings", "cheapest model for classification", and in chat tools, "how do I cut my OpenAI bill".

## Where they spend time

- **Hacker News** (Show HN, and every model-launch thread)
- **r/LocalLLaMA** and **r/MachineLearning** for model comparisons
- **Latent Space** (newsletter, podcast and Discord), **TLDR AI**, **Ben's Bites**, **The Pragmatic Engineer**
- **LangChain** and **LlamaIndex** Discords; **MLOps Community** Slack
- X: the people who post benchmark charts within an hour of every model release, and the replies under provider pricing announcements

## First 100 users in 30 days, no budget

1. **Week 1 — Show HN.** "Show HN: I priced 18 LLMs against your actual workload (no login)". Lead with the methodology page and the open pricing sources, because HN rewards auditable math. Be in the thread all day. Target: 40 reports.
2. **Week 1–2 — Launch-day replies.** Every new model or price change produces a thread asking "should I switch?". Reply with a shared report URL for a typical workload on the new prices. The dynamic preview image does the selling. Target: 20 reports.
3. **Week 2 — Three teardown posts.** "What a support bot costs on 18 models", "Is prompt caching worth it below 10k requests a month?" (answer: often no, and we say so), "Batch pricing: the 50% nobody claims". Each post embeds a live report link. Submit to TLDR AI and Latent Space. Target: 25 reports.
4. **Week 3 — Direct outreach.** 50 personal messages to engineers who have publicly complained about LLM bills, each with a pre-filled report for a workload like theirs. Target: 10 reports and 3 conversations.
5. **Week 4 — The share loop.** Every report page ends with "Run your own numbers". Measure report-to-new-report referrals and fix whatever blocks sharing. Target: 10 reports.

## The channel only Meterline has

Meterline runs a routing gateway, so it sees real, anonymised traffic patterns: which request types route to small models without quality complaints. It can publish a quarterly **"what actually gets routed" index** (aggregate shares by task type) that no calculator-only competitor can produce, and use those measured splits as the engine's routing assumptions. The tool becomes more accurate than anything a blogger can build, and the index is link-bait for exactly the audience above.

## Good week-1 numbers

- 300 unique visitors, 90 completed reports (30% visit-to-report)
- 25% of reports show savings above $1,000/month
- 15 emails saved, 3 call requests
- 10% of report URLs opened by someone other than their creator
- Front page of HN for at least two hours
