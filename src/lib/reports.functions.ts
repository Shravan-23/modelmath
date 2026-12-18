import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { createReport, getPublicReport, saveLead } from "./reports.server";
import { workloadSchema } from "./workload";

export const SPEND_BANDS = [
  "Under $1k",
  "$1k-$10k",
  "$10k-$50k",
  "$50k-$250k",
  "Over $250k",
] as const;

export const createReportFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ workload: workloadSchema }).parse(d))
  .handler(async ({ data }) => createReport(data.workload));

export const getReportFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().min(6).max(20) }).parse(d))
  .handler(async ({ data }) => {
    const report = await getPublicReport(data.id);
    if (!report) throw notFound();
    return report;
  });

const leadSchema = z.object({
  reportId: z.string().regex(/^[a-z0-9]{6,20}$/),
  kind: z.enum(["report", "call", "price_alert"]),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(60).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
});

export const saveLeadFn = createServerFn({ method: "POST" })
  .inputValidator((d) => leadSchema.parse(d))
  .handler(async ({ data }) => saveLead(data));
