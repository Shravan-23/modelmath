import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { ActionPlan } from "@/components/report/action-plan";
import { DownloadSummary } from "@/components/report/download-summary";
import { LeadForm } from "@/components/report/lead-form";
import { LineCard } from "@/components/report/line-card";
import { SavingsRange } from "@/components/report/savings-range";
import { ShareBar } from "@/components/report/share-bar";
import { Waterfall } from "@/components/report/waterfall";
import { WhatIf } from "@/components/report/what-if";
import { buildActionPlan } from "@/lib/engine/actions";
import { METERLINE_DISCOUNT } from "@/lib/engine/assumptions";
import { savingsRange } from "@/lib/engine/engine";
import { usd, usdShort } from "@/lib/format";
import { reportMarkdown } from "@/lib/report-markdown";
import { getReportFn } from "@/lib/reports.functions";

const reportQuery = (id: string) =>
  queryOptions({
    queryKey: ["report", id],
    queryFn: () => getReportFn({ data: { id } }),
    staleTime: Infinity,
  });

export const Route = createFileRoute("/r/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(reportQuery(params.id)),
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: "Report — ModelMath" }, { name: "robots", content: "noindex" }] };
    }
    const { totals, verdict } = loaderData.result;
    const title =
      verdict === "efficient"
        ? "This LLM setup is already lean — ModelMath"
        : `${usdShort(totals.annualSavings)}/yr in LLM API savings found — ModelMath`;
    const description =
      verdict === "efficient"
        ? `ModelMath checked a ${usdShort(totals.current)}/mo LLM workload and found nothing worth changing. Check yours free.`
        : `From ${usdShort(totals.current)} to ${usdShort(totals.optimised)} a month (${Math.round(totals.savingsPct * 100)}% lower) with cheaper models, caching, batch and routing. Check yours free.`;
    const image = `${loaderData.origin}/api/public/og/${params.id}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: `${loaderData.origin}/r/${params.id}` },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
    };
  },
  component: ReportPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">We can't find that report</h1>
      <p className="mt-3 text-muted-foreground">
        The link may be mistyped. You can build a new one in about a minute.
      </p>
      <Link
        to="/"
        hash="calculator"
        className="mt-6 inline-flex h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground"
      >
        Check my LLM bill
      </Link>
    </div>
  ),
  errorComponent: ({ reset }: ErrorComponentProps) => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">This report didn't load</h1>
      <p className="mt-3 text-muted-foreground">Something went wrong on our side.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </div>
  ),
});

function ReportPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(reportQuery(id));
  const { result, origin, workload } = data;
  const { totals, verdict } = result;
  const url = `${origin}/r/${id}`;
  const pct = Math.round(totals.savingsPct * 100);
  const efficient = verdict === "efficient";

  // Reports saved before ranges existed get theirs worked out from the stored inputs.
  const range = result.range ?? (workload ? savingsRange(workload, totals.monthlySavings) : null);
  const actions = buildActionPlan(workload, result);
  const markdown = reportMarkdown({ url, createdAt: data.createdAt, result, range, actions });

  const shareText = efficient
    ? `ModelMath checked our LLM API setup and found nothing worth trimming.`
    : `ModelMath found ${usdShort(totals.annualSavings)}/yr in LLM API savings (${pct}% off our bill).`;

  return (
    <div className="bg-hero">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="tabular text-xs uppercase tracking-widest text-muted-foreground">
          LLM cost report · {new Date(data.createdAt).toISOString().slice(0, 10)}
        </p>
        <h1 className="mt-3 max-w-3xl text-balance text-3xl font-bold sm:text-5xl">
          {efficient
            ? "This setup is already lean. We wouldn't change it."
            : `This workload could cost ${pct}% less.`}
        </h1>

        <dl className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5">
            <dt className="text-sm text-muted-foreground">Current monthly spend</dt>
            <dd className="tabular mt-2 text-3xl font-semibold sm:text-4xl">
              {usd(totals.current)}
            </dd>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <dt className="text-sm text-muted-foreground">Optimised monthly spend</dt>
            <dd className="tabular mt-2 text-3xl font-semibold sm:text-4xl">
              {usd(totals.optimised)}
            </dd>
          </div>
          <div className="rounded-2xl border border-primary/60 bg-primary/10 p-5 shadow-glow">
            <dt className="text-sm text-muted-foreground">Annual savings</dt>
            <dd className="tabular mt-2 text-3xl font-semibold text-primary sm:text-4xl">
              {usd(totals.annualSavings)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <ShareBar url={url} text={shareText} />
            <DownloadSummary markdown={markdown} filename={`modelmath-report-${id}.md`} />
          </div>
          <Link
            to="/"
            hash="calculator"
            className="text-sm underline underline-offset-4 hover:text-primary"
          >
            Run your own numbers
          </Link>
        </div>

        {efficient && (
          <p className="mt-8 rounded-2xl border bg-card p-5 text-muted-foreground">
            <strong className="text-foreground">Honest answer:</strong> we found{" "}
            {totals.monthlySavings < 0.5
              ? "no savings"
              : `about ${usd(totals.monthlySavings)} a month`}
            , which is not worth a migration. Your model choice and pricing levers already fit this
            workload.
          </p>
        )}

        {!efficient && (
          <div className="mt-8 space-y-4">
            <ActionPlan actions={actions} />
            {range && <SavingsRange expected={totals.monthlySavings} range={range} />}
          </div>
        )}

        {verdict === "high" && (
          <div className="mt-8">
            <LeadForm
              reportId={id}
              kind="call"
              emphasised
              title={
                totals.meterlineExtraMonthly >= 100
                  ? `Capture another ${usd(totals.meterlineExtraMonthly)}/mo with Meterline`
                  : "Get these savings without the migration work"
              }
              description={`The ${usd(totals.monthlySavings)}/mo above is what you can do yourself. Meterline's committed capacity takes a further ${Math.round(METERLINE_DISCOUNT * 100)}% off list price on what's left (an assumed flat rate), and its gateway handles the routing for you.`}
              cta="Request a call with Meterline"
              success="Request received. Someone from Meterline will reach out about this report."
            />
          </div>
        )}

        {!efficient && (
          <div className="mt-8">
            <Waterfall totals={totals} />
          </div>
        )}

        {workload && (
          <div className="mt-8">
            <WhatIf key={id} workload={workload} baseline={result} />
          </div>
        )}

        <section className="mt-8 space-y-4" aria-labelledby="lines">
          <h2 id="lines" className="text-2xl font-bold">
            Line by line
          </h2>
          {result.lines.map((line, i) => (
            <LineCard
              key={line.id}
              line={line}
              index={i}
              entered={workload?.lines.find((l) => l.id === line.id)}
            />
          ))}
        </section>

        <div className="mt-8 grid gap-4">
          {efficient ? (
            <LeadForm
              reportId={id}
              kind="price_alert"
              title="Tell me when prices drop for my stack"
              description="Provider prices change every few months. Leave an email and we'll note you against this report's models."
              cta="Add me to the list"
              success="You're on the list for the models in this report."
            />
          ) : (
            <LeadForm
              reportId={id}
              kind="report"
              detailed
              title="Save this report"
              description="Keep this report attached to your email so you can find it again and Meterline can follow up if you want."
              cta="Save my report"
              success={`Saved. Your report lives at ${url}`}
            />
          )}
          {verdict === "moderate" && (
            <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
              Meterline's committed capacity would take a further{" "}
              {usd(totals.meterlineExtraMonthly)}/mo off (assumed flat{" "}
              {Math.round(METERLINE_DISCOUNT * 100)}% off list). At this size the do-it-yourself
              levers above matter more.
            </p>
          )}
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          Estimates use published list prices and the token counts entered. Quality tiers are a
          judgment backed by public benchmarks; test a cheaper model on your own prompts before
          switching.{" "}
          <Link to="/methodology" className="underline underline-offset-4 hover:text-primary">
            Read the methodology
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
