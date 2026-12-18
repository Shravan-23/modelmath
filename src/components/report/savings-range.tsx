import { SCENARIO_PARAMS } from "@/lib/engine/assumptions";
import type { SavingsRange as Range } from "@/lib/engine/engine";
import { usd } from "@/lib/format";

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Three stated scenarios for the two assumptions that are forecasts rather than prices. */
export function SavingsRange({ expected, range }: { expected: number; range: Range }) {
  const max = Math.max(range.optimistic, 1);
  const c = SCENARIO_PARAMS.conservative;
  const o = SCENARIO_PARAMS.optimistic;
  const rows = [
    {
      name: "Conservative",
      value: range.conservative,
      note: `New caches hit ${pct(c.cacheHitRate)} of the time; routing moves half as much traffic.`,
      strong: false,
    },
    {
      name: "Expected",
      value: expected,
      note: `The headline figure: ${pct(SCENARIO_PARAMS.expected.cacheHitRate)} cache hits and our standard routing share.`,
      strong: true,
    },
    {
      name: "Optimistic",
      value: range.optimistic,
      note: `New caches hit ${pct(o.cacheHitRate)}; routing moves ${pct(o.routeShareScale - 1)} more traffic.`,
      strong: false,
    },
  ];
  const fixed = range.conservative === range.optimistic;

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="range-title">
      <h2 id="range-title" className="text-xl font-bold">
        How sure is this number?
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {fixed
          ? "These savings come from list prices and the shares you entered, so they do not move with our caching or routing assumptions."
          : "Model prices are facts. Cache hit rates and routing shares are forecasts, so here is the monthly saving if they turn out worse or better. These are stated scenarios, not guarantees."}
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {rows.map((row) => (
          <li
            key={row.name}
            className={`rounded-xl border p-4 ${row.strong ? "border-primary/60 bg-primary/5" : "bg-surface"}`}
          >
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{row.name}</p>
            <p
              className={`tabular mt-1 text-2xl font-semibold ${row.strong ? "text-primary" : ""}`}
            >
              {usd(row.value)}
              <span className="text-sm font-normal text-muted-foreground">/mo</span>
            </p>
            <span className="mt-3 block h-1.5 rounded bg-muted" aria-hidden="true">
              <span
                className={`block h-full rounded ${row.strong ? "bg-primary" : "bg-muted-foreground/60"}`}
                style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }}
              />
            </span>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{row.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
