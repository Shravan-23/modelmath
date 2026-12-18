import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CACHE_HIT_RATE,
  MAX_TIER,
  METERLINE_DISCOUNT,
  MIN_SWITCH_SAVING,
  ROUTE_SHARE,
  SCENARIO_PARAMS,
  WARM_CACHE_REQUESTS,
} from "@/lib/engine/assumptions";
import { num, perMillion } from "@/lib/format";
import {
  MODELS,
  PRICES_CHECKED_ON,
  PROVIDERS,
  PROVIDER_ORDER,
  TIER_LABEL,
  modelsByProvider,
  type Tier,
} from "@/lib/pricing/catalog";
import { QUALITIES, QUALITY_LABEL, TASKS, TASK_LABEL } from "@/lib/workload";

const TITLE = "Methodology — how ModelMath prices your LLM workload";
const DESCRIPTION =
  "Every price, quality tier and assumption behind ModelMath's savings estimates, including the order levers are applied so nothing is counted twice.";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Methodology,
});

const pctText = (n: number) => `${Math.round(n * 100)}%`;
const TIERS: Tier[] = [1, 2, 3, 4];

function Methodology() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <h1 className="text-4xl font-bold sm:text-5xl">How the math works</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        No model decides your savings. The numbers come from the rules on this page, applied by
        plain code to the workload you enter.
      </p>

      <section className="mt-12" aria-labelledby="order">
        <h2 id="order" className="text-2xl font-bold">
          1. The order levers are applied
        </h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-muted-foreground marker:text-primary">
          <li>
            <strong className="text-foreground">Current cost.</strong> Requests × tokens × published
            list price. If you tick "already caching" or "already batching", those are in your
            baseline.
          </li>
          <li>
            <strong className="text-foreground">Model downgrade.</strong> The cheapest model in a
            tier that meets your quality bar for the task. We only suggest a switch that saves at
            least {pctText(MIN_SWITCH_SAVING)} of the line and $10 a month; less is not worth a
            migration.
          </li>
          <li>
            <strong className="text-foreground">Routing.</strong> A fixed share of easy requests
            goes to a model one tier lower. Skipped when you ask to stay frontier.
          </li>
          <li>
            <strong className="text-foreground">Prompt caching.</strong> Priced on the recommended
            model. We assume {pctText(CACHE_HIT_RATE)} of requests hit a warm cache at{" "}
            {num(WARM_CACHE_REQUESTS)}+ requests a month and proportionally fewer below that, and
            none if the repeated prefix is under the provider's minimum.
          </li>
          <li>
            <strong className="text-foreground">Batch.</strong> The provider's batch discount on the
            share that can wait. Batched requests are not also given the caching discount.
          </li>
          <li>
            <strong className="text-foreground">Meterline.</strong> A flat{" "}
            {pctText(METERLINE_DISCOUNT)} off the optimised list-price spend, shown separately. This
            is an assumption from the brief, not a quote.
          </li>
        </ol>
      </section>

      <section className="mt-12" aria-labelledby="tiers">
        <h2 id="tiers" className="text-2xl font-bold">
          2. Quality tiers
        </h2>
        <p className="mt-3 text-muted-foreground">
          Models are grouped into four tiers using the Artificial Analysis Intelligence Index and
          each provider's own positioning. The table shows the lowest tier we will recommend for a
          task.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => (
            <div key={tier} className="rounded-xl border bg-card p-4">
              <h3 className="text-sm font-semibold text-primary">{TIER_LABEL[tier]}</h3>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {MODELS.filter((m) => m.tier === tier).map((m) => (
                  <li key={m.id}>{m.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-5 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">Lowest recommended tier and routed share per task</caption>
            <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Task
                </th>
                {QUALITIES.map((q) => (
                  <th key={q} scope="col" className="px-4 py-3">
                    {QUALITY_LABEL[q]}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3">
                  Routed share
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {TASKS.map((t) => (
                <tr key={t}>
                  <th scope="row" className="px-4 py-3 font-medium">
                    {TASK_LABEL[t]}
                  </th>
                  {QUALITIES.map((q) => (
                    <td key={q} className="px-4 py-3 text-muted-foreground">
                      {TIER_LABEL[MAX_TIER[t][q]]}
                    </td>
                  ))}
                  <td className="tabular px-4 py-3">{pctText(ROUTE_SHARE[t])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="range">
        <h2 id="range" className="text-2xl font-bold">
          3. Savings range and what-ifs
        </h2>
        <p className="mt-3 text-muted-foreground">
          Two inputs are forecasts, not prices: how often a new prompt cache is hit and how much
          traffic a router can hand to a smaller model. Each report reruns the same engine with a
          conservative set ({pctText(SCENARIO_PARAMS.conservative.cacheHitRate)} cache hits, half
          the routing share) and an optimistic set (
          {pctText(SCENARIO_PARAMS.optimistic.cacheHitRate)} cache hits,{" "}
          {pctText(SCENARIO_PARAMS.optimistic.routeShareScale - 1)} more routing). These are stated
          scenarios, not statistical confidence bounds. A cache you already run is never re-priced.
        </p>
        <p className="mt-3 text-muted-foreground">
          The "What if?" panel on a report changes your inputs (traffic, quality bar, share that can
          wait, repeated prompt share) and runs the identical engine in your browser. Effort levels
          in the action list are fixed rules of thumb per lever, not measurements.
        </p>
      </section>

      <section className="mt-12" aria-labelledby="prices">
        <h2 id="prices" className="text-2xl font-bold">
          4. Prices
        </h2>
        <p className="mt-3 text-muted-foreground">
          USD per 1M tokens, standard tier, checked {PRICES_CHECKED_ON}. DeepSeek rates are a
          time-weighted blend of its peak and off-peak prices.
        </p>
        <div className="mt-5 space-y-6">
          {PROVIDER_ORDER.map((p) => (
            <div key={p} className="overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <caption className="flex items-center justify-between gap-4 bg-muted px-4 py-3 text-left font-semibold">
                  {PROVIDERS[p].name}
                  <a
                    href={PROVIDERS[p].pricingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-normal text-primary underline underline-offset-4"
                  >
                    Official pricing page
                  </a>
                </caption>
                <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2">
                      Model
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Input
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Output
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Cache read
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Cache write
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Batch
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular divide-y">
                  {modelsByProvider(p).map((m) => (
                    <tr key={m.id}>
                      <th scope="row" className="px-4 py-2 font-sans font-medium">
                        {m.name}
                      </th>
                      <td className="px-4 py-2">{perMillion(m.input)}</td>
                      <td className="px-4 py-2">{perMillion(m.output)}</td>
                      <td className="px-4 py-2">
                        {m.cacheRead === null ? "—" : perMillion(m.cacheRead)}
                      </td>
                      <td className="px-4 py-2">
                        {m.cacheWrite === null ? "input rate" : perMillion(m.cacheWrite)}
                      </td>
                      <td className="px-4 py-2">
                        {m.batchDiscount > 0 ? `−${pctText(m.batchDiscount)}` : "none"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 rounded-xl border bg-card p-6">
        <h2 className="text-xl font-bold">Run it on your own numbers</h2>
        <p className="mt-2 text-muted-foreground">It takes about a minute and needs no account.</p>
        <Link
          to="/"
          hash="calculator"
          className="mt-4 inline-flex h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground"
        >
          Check my LLM bill
        </Link>
      </div>
    </div>
  );
}
