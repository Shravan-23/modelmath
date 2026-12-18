import type { ReportResult } from "@/lib/engine/engine";
import { usd } from "@/lib/format";

const LEVERS = [
  { key: "downgrade", label: "Model downgrade", bar: "bg-lever-downgrade" },
  { key: "routing", label: "Routing", bar: "bg-lever-routing" },
  { key: "caching", label: "Prompt caching", bar: "bg-lever-caching" },
  { key: "batch", label: "Batch pricing", bar: "bg-lever-batch" },
] as const;

/** Waterfall from today's bill to the optimised one. Bars are decorative; every value is text. */
export function Waterfall({ totals }: { totals: ReportResult["totals"] }) {
  const base = totals.current > 0 ? totals.current : 1;
  let running = totals.current;

  const rows = LEVERS.map((lever) => {
    const saving = totals.levers[lever.key];
    running -= saving;
    return { ...lever, saving, left: (running / base) * 100, width: (saving / base) * 100 };
  });

  return (
    <div className="rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-xl font-bold">Where the savings come from</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Applied top to bottom. Each lever is measured on what the one above left.
      </p>
      <ul className="mt-6 space-y-3">
        <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[9rem_minmax(0,1fr)_6rem] text-sm">
          <span className="font-medium">Today</span>
          <span
            className="order-last col-span-2 h-5 rounded bg-muted-foreground/40 sm:order-none sm:col-span-1 sm:h-7"
            aria-hidden="true"
          />
          <span className="tabular text-right">{usd(totals.current)}</span>
        </li>
        {rows.map((row) => (
          <li
            key={row.key}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[9rem_minmax(0,1fr)_6rem] text-sm ${row.saving <= 0 ? "text-muted-foreground" : ""}`}
          >
            <span className="flex items-center gap-2">
              <span className={`size-2.5 shrink-0 rounded-full ${row.bar}`} aria-hidden="true" />
              {row.label}
            </span>
            <span
              className="relative order-last col-span-2 h-5 rounded bg-muted sm:order-none sm:col-span-1 sm:h-7"
              aria-hidden="true"
            >
              <span
                className={`absolute inset-y-0 rounded ${row.bar}`}
                style={{
                  left: `${row.left}%`,
                  width: `${Math.max(row.width, row.saving > 0 ? 0.6 : 0)}%`,
                }}
              />
            </span>
            <span className="tabular text-right">
              {row.saving > 0 ? `−${usd(row.saving)}` : "—"}
            </span>
          </li>
        ))}
        <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[9rem_minmax(0,1fr)_6rem] border-t pt-3 text-sm">
          <span className="font-semibold text-primary">Optimised</span>
          <span
            className="order-last col-span-2 h-5 rounded bg-muted sm:order-none sm:col-span-1 sm:h-7"
            aria-hidden="true"
          >
            <span
              className="block h-full rounded bg-primary"
              style={{ width: `${(totals.optimised / base) * 100}%` }}
            />
          </span>
          <span className="tabular text-right font-semibold text-primary">
            {usd(totals.optimised)}
          </span>
        </li>
      </ul>
    </div>
  );
}
