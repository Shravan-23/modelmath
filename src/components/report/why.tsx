import { ChevronDown } from "lucide-react";
import type { Explanation } from "@/lib/engine/explain";

function Column({ title, hint, items }: { title: string; hint: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h5 className="text-sm font-semibold">{title}</h5>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <ul className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
        {items.map((item) => (
          <li key={item} className="border-l-2 border-border pl-3">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Evidence behind one line: arithmetic, assumptions, and when to ignore the advice. */
export function Why({ explanation }: { explanation: Explanation }) {
  return (
    <details className="group mt-5 rounded-xl border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        Why this recommendation?
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="grid gap-6 border-t px-4 py-4 lg:grid-cols-3">
        <Column
          title="Calculated"
          hint="Exact, from your numbers and list prices."
          items={explanation.calculated}
        />
        <Column
          title="Assumed"
          hint="Our judgment or your estimate. Could differ."
          items={explanation.assumed}
        />
        <Column
          title="Don't do this if"
          hint="When the saving isn't worth it."
          items={explanation.cautions}
        />
      </div>
      <p className="border-t px-4 py-3 text-xs text-muted-foreground">
        Prices checked {explanation.checkedOn}:{" "}
        {explanation.sources.map((s, i) => (
          <span key={s.url}>
            {i > 0 && ", "}
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-primary"
            >
              {s.name}
            </a>
          </span>
        ))}
        .
      </p>
    </details>
  );
}
