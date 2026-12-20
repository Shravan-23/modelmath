import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, Plus, Sparkles, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { parseUsageCsv } from "@/lib/csv-import";
import { parseWorkloadText } from "@/lib/intake.functions";
import { createReportFn } from "@/lib/reports.functions";
import { SAMPLES } from "@/lib/samples";
import { LIMITS, newLine, workloadSchema, type WorkloadLine } from "@/lib/workload";
import { LineEditor } from "./line-editor";

const STORAGE_KEY = "modelmath:workload:v1";

const EXAMPLES = [
  "We run a support bot on GPT-6.3 Astra, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.",
  "RAG assistant over our docs on Claude Sonnet 5.5: 15k questions a day, ~6k tokens of context each, short answers.",
  "Coding agent on Gemini 4 Carbon, 3,000 runs a month, each around 30k input and 4k output tokens. Quality can't drop.",
];

type Notice = { tone: "info" | "warn"; text: string } | null;

function freshId(): string {
  return `l-${Math.random().toString(36).slice(2, 10)}`;
}

export function Calculator() {
  const uid = useId();
  const csvInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<WorkloadLine[]>([newLine("l-first")]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Restore after hydration so server and client render the same first frame.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          const s = saved as { text?: unknown; lines?: unknown };
          if (typeof s.text === "string") setText(s.text.slice(0, LIMITS.maxIntakeChars));
          const parsed = workloadSchema.safeParse({ lines: s.lines });
          if (parsed.success) setLines(parsed.data.lines);
        }
      }
    } catch {
      // Corrupt or blocked storage: start from the default form.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, lines }));
    } catch {
      // Storage full or blocked: the form still works, it just won't survive a reload.
    }
  }, [loaded, text, lines]);

  const parse = useServerFn(parseWorkloadText);
  const intake = useMutation({
    mutationFn: (value: string) => parse({ data: { text: value } }),
    onSuccess: (result) => {
      if (result.ok) {
        setLines(result.lines.map((l) => ({ ...l, id: freshId() })));
        setFormError(null);
        setNotice({
          tone: "info",
          text: `We filled in ${result.lines.length} workload line${result.lines.length === 1 ? "" : "s"}. Check the values marked "AI guess" before you continue. Nothing is calculated until you ask. ${result.notes}`,
        });
      } else {
        setNotice({ tone: "warn", text: result.message });
      }
    },
    onError: () =>
      setNotice({
        tone: "warn",
        text: "AI intake isn't available right now. The form below works without it.",
      }),
  });

  const create = useServerFn(createReportFn);
  const submit = useMutation({
    mutationFn: (value: WorkloadLine[]) => create({ data: { workload: { lines: value } } }),
    onSuccess: (result) => {
      if (result.ok) void navigate({ to: "/r/$id", params: { id: result.id } });
      else setFormError(result.message);
    },
    onError: () => setFormError("We couldn't build your report. Please try again."),
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = workloadSchema.safeParse({ lines });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const lineNo = typeof issue?.path[1] === "number" ? issue.path[1] + 1 : 1;
      setFormError(
        `Workload ${lineNo}: check ${String(issue?.path[2] ?? "the values")} (${issue?.message ?? "invalid"}).`,
      );
      return;
    }
    setFormError(null);
    submit.mutate(parsed.data.lines);
  }

  const tooShort = text.trim().length < 10;

  return (
    <div className="space-y-6">
      <section
        aria-labelledby={`${uid}-describe`}
        className="rounded-2xl border bg-card p-4 shadow-glow sm:p-6"
      >
        <div className="mb-3 flex items-center gap-2">
          <span className="tabular rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
            1
          </span>
          <h3 id={`${uid}-describe`} className="text-lg font-semibold">
            Describe it in plain English
          </h3>
          <span className="text-sm text-muted-foreground">(optional)</span>
        </div>
        <label htmlFor={`${uid}-text`} className="sr-only">
          Describe your LLM workload
        </label>
        <textarea
          id={`${uid}-text`}
          className="field h-auto min-h-28 resize-y py-3 leading-relaxed"
          maxLength={LIMITS.maxIntakeChars}
          placeholder="We run a support bot on GPT-6.3 Astra, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((example, i) => (
            <button
              key={example}
              type="button"
              className="rounded-full border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              onClick={() => setText(example)}
            >
              Try example {i + 1}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            <span className="tabular">{text.length}</span> / {LIMITS.maxIntakeChars} characters. AI
            only fills in the form; the math is plain code.
          </p>
          <button
            type="button"
            disabled={tooShort || intake.isPending}
            onClick={() => {
              setNotice(null);
              intake.mutate(text.trim());
            }}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-primary px-4 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {intake.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            {intake.isPending ? "Reading your description" : "Fill in the form for me"}
          </button>
        </div>
        <div aria-live="polite" className="mt-3 empty:hidden">
          {intake.isPending && (
            <p className="text-sm text-muted-foreground">
              This can take up to a minute. You can also fill in the form below yourself right now.
            </p>
          )}
          {notice && !intake.isPending && (
            <p
              className={`rounded-md border px-3 py-2 text-sm ${notice.tone === "warn" ? "border-warning/50 text-warning" : "border-primary/40 text-foreground"}`}
            >
              {notice.text}
            </p>
          )}
        </div>
      </section>

      <form onSubmit={onSubmit} noValidate aria-labelledby={`${uid}-review`} className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="tabular rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
            2
          </span>
          <h3 id={`${uid}-review`} className="text-lg font-semibold">
            Review your workload
          </h3>
        </div>
        <div className="rounded-xl border border-dashed p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              No numbers to hand? Load a sample workload (made-up figures) or import a console CSV.
            </p>
            <div>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                aria-label="Import OpenAI or Anthropic usage CSV"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const content = await file.text();
                  const parsed = parseUsageCsv(content);
                  if (parsed.ok) {
                    setLines(parsed.lines.map((l) => ({ ...l, id: freshId() })));
                    setFormError(null);
                    setNotice({ tone: "info", text: parsed.summary });
                  } else {
                    setNotice({ tone: "warn", text: parsed.message });
                  }
                }}
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary"
              >
                <Upload className="size-3.5 text-primary" aria-hidden="true" />
                Import usage CSV
              </button>
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setLines(sample.lines.map((l) => newLine(freshId(), l)));
                  setFormError(null);
                  setNotice(null);
                }}
                className="rounded-lg border bg-card px-3 py-2 text-left transition-colors hover:border-primary"
              >
                <span className="block text-sm font-medium">Sample: {sample.name}</span>
                <span className="block text-xs text-muted-foreground">{sample.blurb}</span>
              </button>
            ))}
          </div>
        </div>
        {lines.map((line, i) => (
          <LineEditor
            key={line.id}
            index={i}
            line={line}
            canRemove={lines.length > 1}
            onChange={(next) => setLines((all) => all.map((l) => (l.id === line.id ? next : l)))}
            onRemove={() => setLines((all) => all.filter((l) => l.id !== line.id))}
          />
        ))}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={lines.length >= LIMITS.maxLines}
            onClick={() => setLines((all) => [...all, newLine(freshId())])}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors hover:border-primary disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add another workload
          </button>
          <button
            type="submit"
            disabled={submit.isPending}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submit.isPending ? "Running the numbers" : "Show my savings"}
            {submit.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <p role="alert" className="text-sm text-destructive empty:hidden">
          {formError}
        </p>
      </form>
    </div>
  );
}
