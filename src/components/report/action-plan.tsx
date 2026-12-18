import type { Action, Effort } from "@/lib/engine/actions";
import { usd } from "@/lib/format";

const DOT: Record<Action["lever"], string> = {
  downgrade: "bg-lever-downgrade",
  routing: "bg-lever-routing",
  caching: "bg-lever-caching",
  batch: "bg-lever-batch",
};

const EFFORT_CLASS: Record<Effort, string> = {
  Low: "border-primary/50 text-primary",
  Medium: "border-warning/50 text-warning",
  High: "border-destructive/50 text-destructive",
};

export function ActionPlan({ actions }: { actions: Action[] }) {
  if (actions.length === 0) return null;
  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="plan-title">
      <h2 id="plan-title" className="text-xl font-bold">
        What to do first
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Every change in this report, biggest monthly saving first. Effort is our rule-of-thumb
        estimate, not a quote.
      </p>
      <ol className="mt-5 space-y-3">
        {actions.map((a, i) => (
          <li
            key={a.key}
            className={`rounded-xl border p-4 ${i === 0 ? "border-primary/60 bg-primary/5" : "bg-surface"}`}
          >
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{a.title}</p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={`size-2 shrink-0 rounded-full ${DOT[a.lever]}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{a.lineLabel}</span>
                </p>
              </div>
              <div className="col-start-2 flex items-center gap-3 sm:col-start-3 sm:flex-col sm:items-end sm:gap-1">
                <p className="tabular text-lg font-semibold text-primary">
                  {usd(a.monthlySaving)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${EFFORT_CLASS[a.effort]}`}
                >
                  {a.effort} effort
                </span>
              </div>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Work</dt>
                <dd className="mt-0.5 text-muted-foreground">{a.effortNote}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Risk</dt>
                <dd className="mt-0.5 text-muted-foreground">{a.risk}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Check first
                </dt>
                <dd className="mt-0.5 text-muted-foreground">{a.validate}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}
