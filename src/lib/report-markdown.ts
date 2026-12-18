import type { Action } from "./engine/actions";
import type { ReportResult, SavingsRange } from "./engine/engine";
import { usd } from "./format";
import { PRICES_CHECKED_ON } from "./pricing/catalog";

/** Plain-text summary a visitor can paste into a ticket or a doc. */
export function reportMarkdown(input: {
  url: string;
  createdAt: string;
  result: ReportResult;
  range: SavingsRange | null;
  actions: Action[];
}): string {
  const { result, range, actions } = input;
  const t = result.totals;
  const out: string[] = [];

  out.push("# LLM cost report (ModelMath)", "");
  out.push(`Report: ${input.url}`);
  out.push(
    `Created: ${input.createdAt.slice(0, 10)} · List prices checked: ${PRICES_CHECKED_ON}`,
    "",
  );

  out.push("## Summary", "");
  out.push("| | Monthly | Annual |", "| --- | ---: | ---: |");
  out.push(`| Current spend | ${usd(t.current)} | ${usd(t.current * 12)} |`);
  out.push(`| Optimised spend | ${usd(t.optimised)} | ${usd(t.optimised * 12)} |`);
  out.push(
    `| Savings (${Math.round(t.savingsPct * 100)}%) | ${usd(t.monthlySavings)} | ${usd(t.annualSavings)} |`,
    "",
  );
  if (range && result.verdict !== "efficient") {
    out.push(
      `Range if caching and routing do worse or better than expected: ${usd(range.conservative)} to ${usd(range.optimistic)} a month. These are stated scenarios, not guarantees.`,
      "",
    );
  }

  if (actions.length > 0) {
    out.push("## What to do, biggest saving first", "");
    actions.forEach((a, i) => {
      out.push(`${i + 1}. **${a.title}** (${a.lineLabel}): saves ${usd(a.monthlySaving)}/mo`);
      out.push(`   - Effort (estimate): ${a.effort}. ${a.effortNote}`);
      out.push(`   - Risk: ${a.risk}`);
      out.push(`   - [ ] Check first: ${a.validate}`);
    });
    out.push("");
  } else {
    out.push("## What to do", "", "Nothing. This setup is already efficient.", "");
  }

  out.push("## Line by line", "");
  out.push(
    "| Line | Now | Recommended | Now /mo | Optimised /mo |",
    "| --- | --- | --- | ---: | ---: |",
  );
  for (const l of result.lines) {
    const rec = l.routeModel ? `${l.recommendedModel} + ${l.routeModel}` : l.recommendedModel;
    out.push(
      `| ${l.label.replace(/\|/g, "/")} | ${l.currentModel} | ${rec} | ${usd(l.currentCost)} | ${usd(l.optimisedCost)} |`,
    );
  }
  out.push("");
  out.push(
    "Estimates use published list prices and the token counts entered. Quality tiers are a judgment backed by public benchmarks: test a cheaper model on your own prompts before switching.",
    "",
  );
  return out.join("\n");
}
