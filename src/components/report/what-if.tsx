import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, RotateCcw } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { analyseWorkload, type ReportResult } from "@/lib/engine/engine";
import {
  NO_CHANGE,
  TRAFFIC_RANGE,
  applyWhatIf,
  isUnchanged,
  weightedPct,
  type WhatIf as Adjustments,
} from "@/lib/engine/whatif";
import { usd } from "@/lib/format";
import { createReportFn } from "@/lib/reports.functions";
import { QUALITIES, QUALITY_LABEL, type Quality, type Workload } from "@/lib/workload";

const PRESETS: { name: string; change: Partial<Adjustments> }[] = [
  { name: "Traffic doubles", change: { trafficMultiplier: 2 } },
  { name: "Everything must stay frontier", change: { quality: "frontier" } },
  { name: "Half the work can wait", change: { batchablePct: 50 } },
  { name: "Long shared prompt", change: { cachedPrefixPct: 70 } },
];

function delta(now: number, before: number): string {
  const d = now - before;
  if (Math.abs(d) < 0.5) return "no change";
  return `${d > 0 ? "+" : "−"}${usd(Math.abs(d))} vs this report`;
}

function recommendation(line: ReportResult["lines"][number]): string {
  return line.routeModel ? `${line.recommendedModel} + ${line.routeModel}` : line.recommendedModel;
}

export function WhatIf({ workload, baseline }: { workload: Workload; baseline: ReportResult }) {
  const uid = useId();
  const navigate = useNavigate();
  const [w, setW] = useState<Adjustments>(NO_CHANGE);
  const [error, setError] = useState<string | null>(null);

  const unchanged = isUnchanged(w);
  const adjustedWorkload = useMemo(() => applyWhatIf(workload, w), [workload, w]);
  // With nothing changed, show the saved report's own numbers rather than a recalculation.
  const result = useMemo(
    () => (unchanged ? baseline : analyseWorkload(adjustedWorkload)),
    [unchanged, baseline, adjustedWorkload],
  );

  const changes = result.lines.flatMap((line) => {
    const before = baseline.lines.find((l) => l.id === line.id);
    if (!before || recommendation(before) === recommendation(line)) return [];
    return [
      { id: line.id, label: line.label, from: recommendation(before), to: recommendation(line) },
    ];
  });

  const create = useServerFn(createReportFn);
  const save = useMutation({
    mutationFn: (value: Workload) => create({ data: { workload: value } }),
    onSuccess: (r) => {
      if (r.ok) void navigate({ to: "/r/$id", params: { id: r.id } });
      else setError(r.message);
    },
    onError: () => setError("We couldn't save that scenario. Please try again."),
  });

  const batchValue = w.batchablePct ?? Math.round(weightedPct(workload, "batchablePct"));
  const prefixValue = w.cachedPrefixPct ?? Math.round(weightedPct(workload, "cachedPrefixPct"));
  const t = result.totals;
  const b = baseline.totals;

  const stats = [
    { name: "Spend today", value: t.current, base: b.current, accent: false },
    { name: "After changes", value: t.optimised, base: b.optimised, accent: false },
    { name: "Monthly savings", value: t.monthlySavings, base: b.monthlySavings, accent: true },
  ];

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby={`${uid}-title`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-xl font-bold">
            What if things change?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Move a control and the same engine reruns on this workload. Nothing is saved until you
            ask.
          </p>
        </div>
        <button
          type="button"
          disabled={unchanged}
          onClick={() => {
            setW(NO_CHANGE);
            setError(null);
          }}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border px-3 text-sm transition-colors hover:border-primary disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setW({ ...NO_CHANGE, ...p.change })}
            className="rounded-full border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${uid}-traffic`} className="text-sm font-medium">
                Traffic
              </label>
              <output htmlFor={`${uid}-traffic`} className="tabular text-sm text-primary">
                {w.trafficMultiplier === 1 ? "As entered" : `${w.trafficMultiplier}× requests`}
              </output>
            </div>
            <input
              id={`${uid}-traffic`}
              type="range"
              className="mt-2 w-full"
              min={TRAFFIC_RANGE.min}
              max={TRAFFIC_RANGE.max}
              step={TRAFFIC_RANGE.step}
              value={w.trafficMultiplier}
              onChange={(e) => setW({ ...w, trafficMultiplier: Number(e.target.value) })}
            />
          </div>

          <fieldset>
            <legend className="text-sm font-medium">Quality bar</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {([null, ...QUALITIES] as (Quality | null)[]).map((q) => {
                const id = `${uid}-q-${q ?? "entered"}`;
                return (
                  <div key={id}>
                    <input
                      id={id}
                      type="radio"
                      name={`${uid}-quality`}
                      className="peer sr-only"
                      checked={w.quality === q}
                      onChange={() => setW({ ...w, quality: q })}
                    />
                    <label
                      htmlFor={id}
                      className="flex h-10 cursor-pointer items-center justify-center rounded-md border px-2 text-center text-xs transition-colors hover:border-primary peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
                    >
                      {q === null ? "As entered" : QUALITY_LABEL[q]}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${uid}-batch`} className="text-sm font-medium">
                Work that can wait a day
              </label>
              <output htmlFor={`${uid}-batch`} className="tabular text-sm text-primary">
                {w.batchablePct === null ? "As entered" : `${w.batchablePct}% of every line`}
              </output>
            </div>
            <input
              id={`${uid}-batch`}
              type="range"
              className="mt-2 w-full"
              min={0}
              max={100}
              step={5}
              value={batchValue}
              onChange={(e) => setW({ ...w, batchablePct: Number(e.target.value) })}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${uid}-prefix`} className="text-sm font-medium">
                Prompt that repeats every call
              </label>
              <output htmlFor={`${uid}-prefix`} className="tabular text-sm text-primary">
                {w.cachedPrefixPct === null ? "As entered" : `${w.cachedPrefixPct}% of every line`}
              </output>
            </div>
            <input
              id={`${uid}-prefix`}
              type="range"
              className="mt-2 w-full"
              min={0}
              max={100}
              step={5}
              value={prefixValue}
              onChange={(e) => setW({ ...w, cachedPrefixPct: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="flex flex-col rounded-xl border bg-surface p-4">
          <dl className="grid gap-3">
            {stats.map((s) => (
              <div
                key={s.name}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b pb-3 last:border-b-0 last:pb-0"
              >
                <dt className="text-sm text-muted-foreground">{s.name}</dt>
                <dd className="text-right">
                  <span
                    className={`tabular block text-2xl font-semibold ${s.accent ? "text-primary" : ""}`}
                  >
                    {usd(s.value)}
                  </span>
                  <span className="tabular block text-xs text-muted-foreground">
                    {unchanged ? "this report" : delta(s.value, s.base)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 border-t pt-4 text-sm" aria-live="polite">
            {unchanged ? (
              <p className="text-muted-foreground">
                Try a preset above, or move a slider, to see how the advice holds up.
              </p>
            ) : changes.length === 0 ? (
              <p className="text-muted-foreground">
                The recommended models stay the same. Only the amounts move.
              </p>
            ) : (
              <>
                <p className="font-medium">The advice changes:</p>
                <ul className="mt-2 space-y-1.5 text-muted-foreground">
                  {changes.map((c) => (
                    <li key={c.id}>
                      <span className="text-foreground">{c.label}:</span> {c.to}{" "}
                      <span className="text-xs">(was {c.from})</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="mt-auto pt-4">
            <button
              type="button"
              disabled={unchanged || save.isPending}
              onClick={() => {
                setError(null);
                save.mutate(adjustedWorkload);
              }}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-primary px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              {save.isPending ? "Saving this scenario" : "Save this scenario as a new report"}
              {save.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="size-4" aria-hidden="true" />
              )}
            </button>
            <p role="alert" className="mt-2 text-sm text-destructive empty:hidden">
              {error}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
