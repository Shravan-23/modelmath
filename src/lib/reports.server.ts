import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { analyseWorkload, type ReportResult } from "./engine/engine";
import { allow, clientKey } from "./guard.server";
import { workloadSchema, type Workload } from "./workload";

const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

function newReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

export type CreateReportResult = { ok: true; id: string } | { ok: false; message: string };

export async function createReport(workload: Workload): Promise<CreateReportResult> {
  if (!(await allow("report", await clientKey()))) {
    return { ok: false, message: "Too many reports from this network. Try again in an hour." };
  }
  const result = analyseWorkload(workload);
  const id = newReportId();
  // Labels are free text typed by the visitor; nothing else in a workload is personal.
  const { error } = await supabaseAdmin.from("reports").insert({
    id,
    workload: JSON.parse(JSON.stringify(workload)),
    result: JSON.parse(JSON.stringify(result)),
    monthly_savings: result.totals.monthlySavings,
  });
  if (error) {
    console.error("report insert failed", error.message);
    return { ok: false, message: "We couldn't save your report. Please try again." };
  }
  return { ok: true, id };
}

export interface PublicReport {
  id: string;
  createdAt: string;
  result: ReportResult;
  /** What the visitor entered; null if an old row no longer matches the schema. */
  workload: Workload | null;
  origin: string;
}

function requestOrigin(): string {
  const host = getRequestHeader("x-forwarded-host") ?? getRequestHeader("host");
  if (host) {
    const proto =
      getRequestHeader("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return new URL(getRequest().url).origin;
}

export async function loadReportResult(
  id: string,
): Promise<{ result: ReportResult; workload: Workload | null; createdAt: string } | null> {
  if (!/^[a-z0-9]{6,20}$/.test(id)) return null;
  const { data, error } = await supabaseAdmin
    .from("reports")
    .select("result, workload, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Report lookup failed");
  if (!data) return null;
  const workload = workloadSchema.safeParse(data.workload);
  return {
    result: data.result as unknown as ReportResult,
    workload: workload.success ? workload.data : null,
    createdAt: data.created_at,
  };
}

/** Public view of a report: models, volumes and savings only. Leads are never joined in. */
export async function getPublicReport(id: string): Promise<PublicReport | null> {
  const row = await loadReportResult(id);
  if (!row) return null;
  return {
    id,
    createdAt: row.createdAt,
    result: row.result,
    workload: row.workload,
    origin: requestOrigin(),
  };
}

export interface LeadInput {
  reportId: string;
  kind: "report" | "call" | "price_alert";
  email: string;
  company?: string | undefined;
  role?: string | undefined;
  spendBand?: string | undefined;
}

export type LeadResult = { ok: true } | { ok: false; message: string };

export async function saveLead(input: LeadInput): Promise<LeadResult> {
  if (!(await allow("lead", await clientKey()))) {
    return { ok: false, message: "Too many submissions from this network. Try again in an hour." };
  }
  const { error } = await supabaseAdmin.from("leads").upsert(
    {
      report_id: input.reportId,
      kind: input.kind,
      email: input.email.toLowerCase(),
      company: input.company || null,
      role: input.role || null,
      spend_band: input.spendBand || null,
    },
    { onConflict: "report_id,email,kind" },
  );
  if (error) {
    console.error("lead insert failed", error.code);
    return {
      ok: false,
      message:
        error.code === "23503"
          ? "That report no longer exists."
          : "We couldn't save that. Please try again.",
    };
  }
  return { ok: true };
}
