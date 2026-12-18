/**
 * Orders a report's recommendations into a to-do list, biggest monthly saving first.
 * Effort and risk are fixed rules of thumb per lever, stated as estimates in the UI.
 */
import { getModel } from "../pricing/catalog";
import type { Workload } from "../workload";
import type { LeverSavings, ReportResult } from "./engine";

export type Effort = "Low" | "Medium" | "High";
export type LeverKey = keyof LeverSavings;

export interface Action {
  key: string;
  lineLabel: string;
  lever: LeverKey;
  title: string;
  monthlySaving: number;
  effort: Effort;
  effortNote: string;
  risk: string;
  validate: string;
}

/** Actions under this monthly saving are noise, not a task for an engineer. */
export const MIN_ACTION_USD = 1;

export function buildActionPlan(workload: Workload | null, result: ReportResult): Action[] {
  const actions: Action[] = [];

  for (const line of result.lines) {
    const entered = workload?.lines.find((l) => l.id === line.id);
    const from = entered ? getModel(entered.modelId) : undefined;
    const pickedId = line.options.find((o) => o.isRecommended)?.modelId;
    const to = pickedId ? getModel(pickedId) : undefined;
    const crossProvider = from !== undefined && to !== undefined && from.provider !== to.provider;
    const add = (a: Omit<Action, "key" | "lineLabel" | "monthlySaving">) => {
      const monthlySaving = line.levers[a.lever];
      if (monthlySaving < MIN_ACTION_USD) return;
      actions.push({ ...a, key: `${line.id}-${a.lever}`, lineLabel: line.label, monthlySaving });
    };

    if (line.switched) {
      add({
        lever: "downgrade",
        title: `Move from ${line.currentModel} to ${line.recommendedModel}`,
        effort: crossProvider ? "High" : "Medium",
        effortNote: crossProvider
          ? "New provider: SDK, prompts, keys and contracts."
          : "Same provider: change the model name, then re-tune prompts.",
        risk: "Quality may drop on your hardest inputs.",
        validate: `Run 50-100 real requests through both models and compare the answers before sending live traffic.`,
      });
    }
    if (line.routeModel) {
      add({
        lever: "routing",
        title: `Route ${Math.round(line.routeShare * 100)}% of requests to ${line.routeModel}`,
        effort: "High",
        effortNote: "Needs a rule or classifier that spots easy requests.",
        risk: "A hard request sent to the small model gets a worse answer.",
        validate:
          "Start with one obvious rule (for example short questions), send 5% of traffic, and watch complaint or retry rates.",
      });
    }
    add({
      lever: "caching",
      title: "Turn on prompt caching for the repeated prefix",
      effort: "Low",
      effortNote: "Usually a flag or a reordered prompt.",
      risk: "No quality risk. Savings vanish if the prefix changes between calls.",
      validate:
        "Check the cached-token count in the API response after a day of traffic matches the share you entered.",
    });
    add({
      lever: "batch",
      title: "Send the work that can wait through the batch API",
      effort: "Medium",
      effortNote: "A queue plus a job that collects results.",
      risk: "Results arrive within 24 hours, not seconds.",
      validate: "Confirm with whoever uses the output that next-day is acceptable.",
    });
  }

  return actions.sort((a, b) => b.monthlySaving - a.monthlySaving);
}
