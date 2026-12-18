# Metrics

> Draft. Adjust once real usage exists.

## North Star

**Qualified reports per week:** reports showing more than $1,000/month in savings whose creator took a follow-up action (saved it with an email, requested a call, or had the link opened by someone else).

Why this and not visits or reports: people use a cost calculator a few times a year, so frequency metrics are meaningless. What matters is whether each use (a) found real money, which is the value to the user, and (b) left a trace Meterline can act on or that spreads, which is the value to the business. A report that finds $40 or that nobody acts on is a pleasant dead end. Daily active users would reward the wrong thing: someone re-running the calculator daily is confused, not engaged.

## Three input metrics

1. **Visit-to-report completion rate.** Of people who land, how many reach a results page. This measures intake friction, especially how well plain-English intake gets users past token counts. Target 30%.
2. **Share of reports above $1,000/month.** This measures audience quality: are the right-sized teams arriving? It is driven by channel choice, not product. Target 25%.
3. **Report share rate.** Share of report URLs opened by a second visitor within 7 days. This is the growth loop. Target 10%.

## What to instrument first

In this order, because each is needed to read the next:

1. `report_created` with total spend band, savings band, verdict, number of lines and whether AI intake was used. No raw workloads in analytics.
2. `intake_result` with outcome: ok, invalid, rate_limited, budget, failed. If "invalid" is above 5%, the prompt is the problem; if "budget" appears at all, the cap is too low or someone is abusing it.
3. `report_viewed` with a flag for "viewer is not the creator" (a first-party cookie set on creation).
4. `lead_saved` by kind: report, call, price alert.
5. Fields edited after AI intake, per field. Which guesses do users correct most? That is the prompt's to-do list.

## What would change my direction

- **Under 10% of reports above $1,000/month after 500 reports:** the tool is reaching hobbyists. Stop broad launches and move to direct outreach, or accept it as a brand asset.
- **Under 1% of high-savings reports requesting a call:** users take the free savings and leave. Either Meterline's 20% is not compelling after self-serve optimisation, or the pitch is in the wrong place. Test offering the gateway (do it for me) rather than the discount.
- **More than 25% of users changing the recommended tier assumption in conversations:** the quality tiers are not trusted, and the product needs a live side-by-side spot-check before anything else.
- **Share rate under 2%:** the report is not something people want to show. Rework the results page before spending more on acquisition.
