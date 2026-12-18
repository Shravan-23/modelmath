import { createFileRoute } from "@tanstack/react-router";
import { usdShort } from "@/lib/format";

/**
 * Public share image for a report. Shows savings figures only; no lead data is read.
 * Open to crawlers by design (no caller to verify), and it only serves what the
 * public report page already shows.
 */
export const Route = createFileRoute("/api/public/og/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { loadReportResult } = await import("@/lib/reports.server");
        const { renderOgPng } = await import("@/lib/og/png.server");
        const row = await loadReportResult(params.id);
        if (!row) return new Response("Not found", { status: 404 });

        const { totals, verdict, lines } = row.result;
        const workloads = `${lines.length} WORKLOAD${lines.length === 1 ? "" : "S"}`;
        const card =
          verdict === "efficient"
            ? {
                kicker: "LLM API SPEND CHECKED",
                headline: "ALREADY LEAN",
                detail: `${workloads} - NOTHING WORTH TRIMMING`,
              }
            : {
                kicker: "LLM API SAVINGS FOUND",
                headline: `${usdShort(totals.annualSavings).toUpperCase()}/YR`,
                detail: `${workloads} - ${Math.round(totals.savingsPct * 100)}% LOWER LLM BILL`,
              };

        const png = await renderOgPng(card);
        return new Response(png as BodyInit, {
          headers: {
            "content-type": "image/png",
            "cache-control": "public, max-age=86400, immutable",
          },
        });
      },
    },
  },
});
