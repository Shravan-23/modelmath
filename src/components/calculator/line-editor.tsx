import { Trash2 } from "lucide-react";
import { useId } from "react";
import {
  PROVIDERS,
  PROVIDER_ORDER,
  getModel,
  modelsByProvider,
  type ProviderId,
} from "@/lib/pricing/catalog";
import {
  QUALITIES,
  QUALITY_LABEL,
  TASKS,
  TASK_LABEL,
  type InferableField,
  type WorkloadLine,
} from "@/lib/workload";

interface Props {
  index: number;
  line: WorkloadLine;
  canRemove: boolean;
  onChange: (line: WorkloadLine) => void;
  onRemove: () => void;
}

function Guess({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 rounded-full border border-warning/50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-warning">
      AI guess
    </span>
  );
}

export function LineEditor({ index, line, canRemove, onChange, onRemove }: Props) {
  const uid = useId();
  const provider: ProviderId = getModel(line.modelId)?.provider ?? "openai";
  const isGuess = (f: InferableField) => line.inferred.includes(f);

  /** Apply an edit and clear the "AI guess" mark on the field the user just confirmed. */
  function set(patch: Partial<WorkloadLine>, field?: InferableField) {
    onChange({
      ...line,
      ...patch,
      inferred: field ? line.inferred.filter((f) => f !== field) : line.inferred,
    });
  }

  const numberField = (
    key: "requestsPerMonth" | "inputTokens" | "outputTokens",
    label: string,
    hint: string,
  ) => (
    <div>
      <label htmlFor={`${uid}-${key}`} className="mb-1.5 flex items-center text-sm font-medium">
        {label}
        <Guess show={isGuess(key)} />
      </label>
      <input
        id={`${uid}-${key}`}
        type="number"
        inputMode="numeric"
        min={key === "outputTokens" ? 0 : 1}
        className="field tabular"
        value={Number.isFinite(line[key]) ? line[key] : ""}
        onChange={(e) => set({ [key]: Math.round(Number(e.target.value)) || 0 }, key)}
        aria-describedby={`${uid}-${key}-hint`}
      />
      <p id={`${uid}-${key}-hint`} className="mt-1 text-xs text-muted-foreground">
        {hint}
      </p>
    </div>
  );

  const shareField = (
    key: "cachedPrefixPct" | "batchablePct",
    label: string,
    hint: string,
    doneKey: "alreadyCaching" | "alreadyBatching",
    doneLabel: string,
  ) => (
    <div>
      <label
        htmlFor={`${uid}-${key}`}
        className="mb-1.5 flex items-center justify-between text-sm font-medium"
      >
        <span className="flex items-center">
          {label}
          <Guess show={isGuess(key)} />
        </span>
        <span className="tabular text-primary">{line[key]}%</span>
      </label>
      <input
        id={`${uid}-${key}`}
        type="range"
        min={0}
        max={100}
        step={5}
        className="h-6 w-full"
        value={line[key]}
        onChange={(e) => set({ [key]: Number(e.target.value) }, key)}
        aria-describedby={`${uid}-${key}-hint`}
      />
      <p id={`${uid}-${key}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
      <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={line[doneKey]}
          onChange={(e) => set({ [doneKey]: e.target.checked })}
        />
        {doneLabel}
      </label>
    </div>
  );

  return (
    <fieldset className="rounded-xl border bg-card p-4 sm:p-5">
      <legend className="sr-only">Workload line {index + 1}</legend>
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <label htmlFor={`${uid}-label`} className="mb-1.5 block text-sm font-medium">
            <span className="tabular mr-2 text-muted-foreground">
              {String(index + 1).padStart(2, "0")}
            </span>
            What is this workload?
          </label>
          <input
            id={`${uid}-label`}
            className="field"
            maxLength={60}
            placeholder="e.g. Support chat bot"
            value={line.label}
            onChange={(e) => set({ label: e.target.value })}
          />
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
            aria-label={`Remove workload line ${index + 1}`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor={`${uid}-provider`} className="mb-1.5 block text-sm font-medium">
            Provider
          </label>
          <select
            id={`${uid}-provider`}
            className="field"
            value={provider}
            onChange={(e) => {
              const first = modelsByProvider(e.target.value as ProviderId)[0];
              if (first) set({ modelId: first.id }, "modelId");
            }}
          >
            {PROVIDER_ORDER.map((p) => (
              <option key={p} value={p}>
                {PROVIDERS[p].name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-model`} className="mb-1.5 flex items-center text-sm font-medium">
            Current model
            <Guess show={isGuess("modelId")} />
          </label>
          <select
            id={`${uid}-model`}
            className="field"
            value={line.modelId}
            onChange={(e) => set({ modelId: e.target.value }, "modelId")}
          >
            {modelsByProvider(provider).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-task`} className="mb-1.5 flex items-center text-sm font-medium">
            Task type
            <Guess show={isGuess("task")} />
          </label>
          <select
            id={`${uid}-task`}
            className="field"
            value={line.task}
            onChange={(e) => set({ task: e.target.value as WorkloadLine["task"] }, "task")}
          >
            {TASKS.map((t) => (
              <option key={t} value={t}>
                {TASK_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor={`${uid}-quality`}
            className="mb-1.5 flex items-center text-sm font-medium"
          >
            Quality bar
            <Guess show={isGuess("quality")} />
          </label>
          <select
            id={`${uid}-quality`}
            className="field"
            value={line.quality}
            onChange={(e) => set({ quality: e.target.value as WorkloadLine["quality"] }, "quality")}
          >
            {QUALITIES.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABEL[q]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {numberField("requestsPerMonth", "Requests per month", "API calls, not users.")}
        {numberField(
          "inputTokens",
          "Input tokens per request",
          "Prompt + context. ~750 words = 1,000.",
        )}
        {numberField("outputTokens", "Output tokens per request", "Average length of the answer.")}
      </div>

      <div className="mt-4 grid gap-5 border-t pt-4 sm:grid-cols-2">
        {shareField(
          "cachedPrefixPct",
          "Repeated prefix share",
          "Part of the input that is identical every call: system prompt, shared context.",
          "alreadyCaching",
          "I already use prompt caching here",
        )}
        {shareField(
          "batchablePct",
          "Can wait up to 24 hours",
          "Share of requests nobody is waiting on: nightly jobs, backfills, evals.",
          "alreadyBatching",
          "I already use batch pricing here",
        )}
      </div>
    </fieldset>
  );
}
