import { ArrowRight } from "lucide-react";
import type { LineResult } from "@/lib/engine/engine";
import { explainLine } from "@/lib/engine/explain";
import { compact, perMillion, usd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/workload";
import { Why } from "./why";

const CHIPS = [
  { key: "downgrade", label: "Downgrade", dot: "bg-lever-downgrade" },
  { key: "routing", label: "Routing", dot: "bg-lever-routing" },
  { key: "caching", label: "Caching", dot: "bg-lever-caching" },
  { key: "batch", label: "Batch", dot: "bg-lever-batch" },
] as const;

export function LineCard({
  line,
  index,
  entered,
}: {
  line: LineResult;
  index: number;
  /** The visitor's own inputs for this line, when the report still has them. */
  entered?: WorkloadLine | undefined;
}) {
  const hasSavings = line.savings >= 0.005;
  return (
    <article className="rounded-2xl border bg-card p-5 sm:p-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="tabular text-xs text-muted-foreground">
            LINE {String(index + 1).padStart(2, "0")}
          </p>
          <h3 className="mt-1 truncate text-xl font-bold">{line.label}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {line.task} · {line.quality} · {compact(line.requestsPerMonth)} requests/mo ·{" "}
            {compact(line.inputTokens)} in / {compact(line.outputTokens)} out
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-muted-foreground">Saves</p>
          <p
            className={`tabular text-2xl font-semibold ${hasSavings ? "text-primary" : "text-muted-foreground"}`}
          >
            {hasSavings ? `${usd(line.savings)}/mo` : "$0"}
          </p>
        </div>
      </header>

      <div className="mt-5 grid items-center gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Now</p>
          <p className="truncate font-medium">{line.currentModel}</p>
          <p className="tabular text-lg">{usd(line.currentCost)}/mo</p>
        </div>
        <ArrowRight className="hidden size-5 text-primary sm:block" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Recommended</p>
          <p className="truncate font-medium">
            {line.recommendedModel}
            {line.routeModel ? ` + ${line.routeModel}` : ""}
          </p>
          <p className="tabular text-lg text-primary">{usd(line.optimisedCost)}/mo</p>
        </div>
      </div>

      <p className="mt-4 font-medium">{line.change}.</p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{line.reason}</p>

      {hasSavings && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Savings by lever">
          {CHIPS.filter((c) => line.levers[c.key] > 0).map((c) => (
            <li
              key={c.key}
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
            >
              <span className={`size-2 rounded-full ${c.dot}`} aria-hidden="true" />
              {c.label}
              <span className="tabular text-muted-foreground">−{usd(line.levers[c.key])}</span>
            </li>
          ))}
        </ul>
      )}

      {entered && <Why explanation={explainLine(entered, line)} />}

      <div className="mt-6">
        <h4 className="text-sm font-semibold">Top options for this line</h4>
        <ul className="mt-3 grid gap-3 lg:grid-cols-3">
          {line.options.map((o) => (
            <li
              key={o.modelId}
              className={`rounded-xl border p-4 ${o.isRecommended ? "border-primary/60 bg-primary/5" : "bg-surface"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{o.name}</p>
                {(o.isRecommended || o.isCurrent) && (
                  <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
                    {o.isRecommended && o.isCurrent ? "Keep" : o.isRecommended ? "Pick" : "Current"}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {o.provider} · {o.tierLabel} tier
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">In / out per 1M</dt>
                  <dd className="tabular">
                    {perMillion(o.input)} / {perMillion(o.output)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Est. monthly</dt>
                  <dd className="tabular">{usd(o.monthlyCost)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{o.tradeoff}</p>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
