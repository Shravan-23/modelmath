# Unit economics

> Draft with stated assumptions. Replace assumptions with anything you learn in customer conversations.

## What a converted customer is worth

Meterline resells committed LLM capacity at a discount and runs a routing gateway.

Assumptions:

- Typical customer from this tool: **$20,000/month** of LLM spend at list price _after_ self-serve optimisation (the tool cuts the bill first, which shrinks the contract but earns the trust).
- Customer pays list minus 20%: **$16,000/month**, so **$192,000 ARR** in contract value.
- Meterline buys capacity at roughly list minus 30% (volume commitments), so gross margin is 10 points of list: $2,000/month, or **12.5% of revenue**, **$24,000 gross profit a year**.
- Average lifetime 24 months (annual commitment, one renewal) with 20% expansion in year two.

**Lifetime gross profit ≈ $24,000 + $28,800 = $52,800 per customer.**

The margin is thin, which is the important fact: this is a volume business, and acquisition has to be cheap.

## Customer acquisition cost by channel

The tool's running cost is negligible (LLM intake is capped at $4/day, about $120/month). The cost is people's time, valued at $75/hour.

| Channel                                 | Monthly cost  | Reports / month     | Customers / month (at funnel below) | CAC          |
| --------------------------------------- | ------------- | ------------------- | ----------------------------------- | ------------ |
| Show HN + launch-thread replies         | 20 h = $1,500 | 300                 | 0.38                                | ~$4,000      |
| Teardown content + newsletters          | 30 h = $2,250 | 400                 | 0.50                                | ~$4,500      |
| Direct outreach with pre-filled reports | 40 h = $3,000 | 100 (higher intent) | 0.50 (4x funnel)                    | ~$6,000      |
| Share loop (report to new report)       | ~$0           | 10–15% on top       | proportional                        | ~$0 marginal |

Add a sales cost of roughly 10 hours per closed deal ($750). Blended CAC ≈ **$5,000–$6,000**, against $52,800 lifetime gross profit: **LTV:CAC of about 9:1**, payback in about 3 months of gross profit.

## The funnel that makes it work

| Step                                | Rate | Per 1,000 reports |
| ----------------------------------- | ---- | ----------------- |
| Report shows > $1,000/month savings | 25%  | 250               |
| Of those, call requested            | 5%   | 12.5              |
| Call request to paying customer     | 10%  | 1.25              |

So **1,000 reports ≈ 1.25 customers ≈ $240k ARR**, and the tool breaks even if report-to-customer stays above roughly **0.02%** (one customer per ~5,000 reports covers blended costs). The sensitive number is call-requested: at 2% instead of 5%, CAC rises to about $13,000, still fine. Below 1%, the tool is a brand asset, not a pipeline.

## $1M ARR in 18 months

$1M ARR ÷ $192k per customer ≈ **5.2 customers**; call it 6 to allow for smaller contracts.

At 1.25 customers per 1,000 reports that is **~4,800 reports in 18 months, about 270 a month**. That is roughly one good Hacker News launch per quarter plus steady content.

What has to be true:

1. Average contract really is around $190k. If the tool attracts $3k/month spenders, 6 customers becomes 40 and the plan fails. So the "> $1,000/month savings" gate must select for size, and outreach must target the $20k+ segment.
2. Meterline's discount is real after the tool has already cut the bill. If self-serve levers remove 60% of spend, the remaining contract must still be worth a sales call.
3. Trust survives the pitch. If users feel the calculator is rigged toward Meterline, the 5% call rate collapses, which is why Meterline's 20% is shown separately and the tool says "you're already efficient" when it is true.
4. Prices are kept current. A stale price table turns the top-of-funnel asset into a liability within one model release.

## The risk in one line

Gross margin of 12.5% means Meterline needs about $8M of contracted spend to make $1M of gross profit. The tool can find the customers; the business model has to carry the rest.
