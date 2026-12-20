import { MODELS } from "./pricing/catalog";
import { LIMITS, newLine, type WorkloadLine } from "./workload";

const MAX_CSV_BYTES = 512 * 1024;
const CATALOG_IDS = new Set(MODELS.map((m) => m.id));

const MODEL_ALIASES: Array<[RegExp, string]> = [
  [/gpt-?6\.3|gpt-?5|gpt-?4\.5|o3|o1(?!-mini)/i, "gpt-6.3-astra"],
  [/gpt-?6\.2|gpt-?4\.1(?!-mini|-nano)|gpt-?4o(?!-mini)/i, "gpt-6.2-sol"],
  [/gpt-?6\.1|gpt-?4\.1-mini|gpt-?4o-mini|o3-mini|o4-mini/i, "gpt-6.1-terra"],
  [/gpt-?6-?luna|gpt-?4\.1-nano|gpt-?3\.5/i, "gpt-6-luna"],
  [/claude.*fable/i, "claude-fable-5.2"],
  [/claude.*opus/i, "claude-opus-5.5"],
  [/claude.*sonnet/i, "claude-sonnet-5.5"],
  [/claude.*haiku/i, "claude-haiku-5.5"],
  [/gemini.*(carbon|ultra|pro)/i, "gemini-4-carbon"],
  [/gemini.*(hydrogen|2\.5-flash(?!-lite)|2\.0-flash(?!-lite))/i, "gemini-4-hydrogen"],
  [/gemini.*(flash-lite|lite|nano)/i, "gemini-3.5-flash-lite"],
  [/mistral.*large/i, "mistral-large-4"],
  [/ministral/i, "ministral-3-3b"],
  [/mistral/i, "mistral-small-4"],
  [/deepseek.*(r1|reasoner|pro|v4)/i, "deepseek-v4-pro"],
  [/deepseek/i, "deepseek-flash"],
  [/120b|70b|llama-?3\.[13]-70b/i, "groq-gpt-oss-120b"],
  [/20b|8b|groq/i, "groq-gpt-oss-20b"],
];

export type CsvImportResult =
  { ok: true; lines: WorkloadLine[]; summary: string } | { ok: false; message: string };

function mapModelId(raw: string): { modelId: string; exact: boolean } {
  const cleaned = raw.trim().toLowerCase();
  if (CATALOG_IDS.has(cleaned)) return { modelId: cleaned, exact: true };
  for (const [pattern, id] of MODEL_ALIASES) {
    if (pattern.test(cleaned)) return { modelId: id, exact: false };
  }
  return { modelId: "gpt-6.2-sol", exact: false };
}

function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function findCol(headers: string[], candidates: string[]): number {
  for (const candidate of candidates) {
    const idx = headers.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

function toNum(value: string | undefined): number {
  if (!value) return 0;
  const n = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function clampInt(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function parseUsageCsv(csvText: string): CsvImportResult {
  if (csvText.length > MAX_CSV_BYTES) {
    return { ok: false, message: "CSV file is too large (max 512 KB)." };
  }
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return { ok: false, message: "CSV needs a header row and at least one usage row." };
  }

  const headers = rows[0]!.map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, "_"));

  const modelIdx = findCol(headers, ["model", "model_id", "model_name", "snapshot_id"]);
  const reqIdx = findCol(headers, [
    "num_model_requests",
    "n_requests",
    "requests",
    "request_count",
    "requests_count",
  ]);
  const inIdx = findCol(headers, [
    "input_tokens",
    "uncached_input_tokens",
    "n_context_tokens_total",
    "prompt_tokens",
    "input_uncached_tokens",
  ]);
  const cachedIdx = findCol(headers, [
    "input_cached_tokens",
    "cache_read_input_tokens",
    "n_cached_context_tokens_total",
    "cached_tokens",
  ]);
  const outIdx = findCol(headers, [
    "output_tokens",
    "n_generated_tokens_total",
    "completion_tokens",
  ]);
  const dateIdx = findCol(headers, ["usage_date_utc", "date", "start_time", "day", "timestamp"]);

  if (modelIdx === -1 || (inIdx === -1 && outIdx === -1)) {
    return {
      ok: false,
      message:
        "Could not find model and token columns. Expected OpenAI or Anthropic console usage CSV headers (model, input_tokens, output_tokens).",
    };
  }

  interface Bucket {
    rawModel: string;
    modelId: string;
    exactModel: boolean;
    requests: number;
    hasRequestsCol: boolean;
    inputTokens: number;
    cachedTokens: number;
    outputTokens: number;
  }

  const buckets = new Map<string, Bucket>();
  const dates = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i]!;
    const rawModel = r[modelIdx] ?? "";
    if (!rawModel) continue;

    const uncachedIn = inIdx !== -1 ? toNum(r[inIdx]) : 0;
    const cachedIn = cachedIdx !== -1 ? toNum(r[cachedIdx]) : 0;
    const totalIn = uncachedIn + cachedIn;
    const totalOut = outIdx !== -1 ? toNum(r[outIdx]) : 0;
    if (totalIn === 0 && totalOut === 0) continue;

    const reqs = reqIdx !== -1 ? toNum(r[reqIdx]) : 0;
    if (dateIdx !== -1 && r[dateIdx]) {
      dates.add(r[dateIdx]!.slice(0, 10));
    }

    const mapped = mapModelId(rawModel);
    const existing = buckets.get(mapped.modelId);
    if (existing) {
      existing.requests += reqs > 0 ? reqs : 1;
      existing.hasRequestsCol = existing.hasRequestsCol || reqs > 0;
      existing.inputTokens += totalIn;
      existing.cachedTokens += cachedIn;
      existing.outputTokens += totalOut;
    } else {
      buckets.set(mapped.modelId, {
        rawModel,
        modelId: mapped.modelId,
        exactModel: mapped.exact,
        requests: reqs > 0 ? reqs : 1,
        hasRequestsCol: reqs > 0,
        inputTokens: totalIn,
        cachedTokens: cachedIn,
        outputTokens: totalOut,
      });
    }
  }

  if (buckets.size === 0) {
    return { ok: false, message: "No non-zero model usage rows found in that CSV." };
  }

  const scaleToMonth = dates.size > 0 && dates.size < 25 ? 30 / dates.size : 1;
  const sorted = [...buckets.values()]
    .sort((a, b) => b.inputTokens + b.outputTokens - (a.inputTokens + a.outputTokens))
    .slice(0, LIMITS.maxLines);

  const lines: WorkloadLine[] = sorted.map((b, idx) => {
    const monthlyRequests = clampInt(b.requests * scaleToMonth, 1, LIMITS.maxRequests);
    const avgIn = clampInt(b.inputTokens / b.requests, 1, LIMITS.maxInputTokens);
    const avgOut = clampInt(b.outputTokens / b.requests, 1, LIMITS.maxOutputTokens);
    const cachedPct =
      b.inputTokens > 0 ? clampInt((b.cachedTokens / b.inputTokens) * 100, 0, 99) : 0;

    const inferred: WorkloadLine["inferred"] = ["task", "quality", "batchablePct"];
    if (!b.exactModel) inferred.push("modelId");
    if (!b.hasRequestsCol) inferred.push("requestsPerMonth");

    const modelName = MODELS.find((m) => m.id === b.modelId)?.name ?? b.rawModel;
    return newLine(`csv-${idx + 1}`, {
      label: `${modelName} usage`,
      modelId: b.modelId,
      requestsPerMonth: monthlyRequests,
      inputTokens: avgIn,
      outputTokens: avgOut,
      task: "chat",
      quality: "good_enough",
      cachedPrefixPct: cachedPct,
      batchablePct: 0,
      inferred,
    });
  });

  const daysNote =
    dates.size > 0 && dates.size < 25
      ? ` Scaled from ${dates.size} day${dates.size === 1 ? "" : "s"} to a 30-day month.`
      : "";
  return {
    ok: true,
    lines,
    summary: `Imported ${lines.length} workload line${lines.length === 1 ? "" : "s"} from CSV.${daysNote} Review task type and quality requirements before calculating.`,
  };
}
