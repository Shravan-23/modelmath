import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { getSql } from "@/lib/db/client.server";
import { sendReportEmail } from "./email.server";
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
  try {
    const sql = getSql();
    await sql`
      INSERT INTO public.reports (id, workload, result, monthly_savings)
      VALUES (
        ${id},
        ${JSON.stringify(workload)}::jsonb,
        ${JSON.stringify(result)}::jsonb,
        ${result.totals.monthlySavings}
      )
    `;
  } catch (error) {
    console.error("report insert failed", error instanceof Error ? error.message : "unknown");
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
  let row: Record<string, unknown> | undefined;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT result, workload, created_at
      FROM public.reports
      WHERE id = ${id}
      LIMIT 1
    `;
    row = rows[0];
  } catch (error) {
    console.error("report lookup failed", error instanceof Error ? error.message : "unknown");
    throw new Error("Report lookup failed");
  }
  if (!row) return null;
  const workload = workloadSchema.safeParse(row["workload"]);
  const rawCreatedAt = row["created_at"];
  const createdAt =
    rawCreatedAt instanceof Date ? rawCreatedAt.toISOString() : String(rawCreatedAt ?? "");
  return {
    result: row["result"] as unknown as ReportResult,
    workload: workload.success ? workload.data : null,
    createdAt,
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
  const email = input.email.toLowerCase();
  try {
    const sql = getSql();
    await sql`
      INSERT INTO public.leads (report_id, kind, email, company, role, spend_band)
      VALUES (
        ${input.reportId},
        ${input.kind},
        ${email},
        ${input.company || null},
        ${input.role || null},
        ${input.spendBand || null}
      )
      ON CONFLICT (report_id, email, kind) DO UPDATE SET
        company = COALESCE(EXCLUDED.company, public.leads.company),
        role = COALESCE(EXCLUDED.role, public.leads.role),
        spend_band = COALESCE(EXCLUDED.spend_band, public.leads.spend_band)
    `;
  } catch (error) {
    const pgCode =
      typeof error === "object" && error !== null && "code" in error
        ? (error as { code?: unknown }).code
        : undefined;
    console.error("lead insert failed", pgCode ?? "unknown");
    return {
      ok: false,
      message:
        pgCode === "23503"
          ? "That report no longer exists."
          : "We couldn't save that. Please try again.",
    };
  }
  const reportUrl = `${requestOrigin()}/r/${input.reportId}`;
  await sendReportEmail({
    to: email,
    reportUrl,
    reportId: input.reportId,
    kind: input.kind,
  });
  return { ok: true };
}
