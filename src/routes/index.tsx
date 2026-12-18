import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Database, GitBranch, Layers, Timer, TrendingDown } from "lucide-react";
import { Calculator } from "@/components/calculator/calculator";
import { MODELS, PROVIDERS, PROVIDER_ORDER, modelsByProvider } from "@/lib/pricing/catalog";

const TITLE = "ModelMath — find the cheaper model for your LLM workload";
const DESCRIPTION =
  "Free, no login. Describe your LLM API workload and see what cheaper models, prompt caching, batch pricing and routing would save you, with every price sourced.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const LEVERS = [
  {
    icon: TrendingDown,
    name: "Model downgrade",
    text: "The cheapest model whose quality tier still meets the bar you set for that task. Applied first, because it changes every price after it.",
    color: "text-lever-downgrade",
  },
  {
    icon: GitBranch,
    name: "Routing",
    text: "Send the easy share of requests to a smaller model and keep the rest where it is. We state the split we assume for each task.",
    color: "text-lever-routing",
  },
  {
    icon: Database,
    name: "Prompt caching",
    text: "Priced on the model we recommend, not the one you are leaving, using each provider's real cache read and write rates.",
    color: "text-lever-caching",
  },
  {
    icon: Timer,
    name: "Batch pricing",
    text: "The provider's batch discount on the share of traffic that can wait up to 24 hours, and nothing on the rest.",
    color: "text-lever-batch",
  },
];

const FAQ = [
  {
    q: "Is my data stored?",
    a: "We store the workload numbers you enter (models, volumes, token counts) so your report has a link you can share. We never see your prompts, API keys or usage logs. Your email is only stored if you choose to save the report, and it never appears on the public page.",
  },
  {
    q: "How accurate is this?",
    a: "The arithmetic is exact for the numbers you give it: it uses published per-token list prices, checked on the date shown in the footer. The estimates are only as good as your token counts, and quality tiers are our judgment backed by public benchmarks, so test a cheaper model on your own prompts before switching.",
  },
  {
    q: "Where does AI come into it?",
    a: "Only in one place: turning a plain-English description into the form fields, which you review before anything is calculated. Every cost and recommendation comes from deterministic code you can read on the methodology page.",
  },
  {
    q: "Why would a company give this away?",
    a: "Meterline sells discounted committed capacity and a routing gateway. Teams with big, inefficient bills are who it can help most, so the tool is honest about savings you can get without it and shows Meterline's 20% separately.",
  },
  {
    q: "What if you find nothing to save?",
    a: "Then the report says so. If your setup is already efficient or the saving is under $50 a month, we tell you it isn't worth a migration.",
  },
];

function Index() {
  return (
    <>
      <section className="bg-hero relative overflow-hidden border-b">
        <div className="dot-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pt-20">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs text-muted-foreground">
            <BadgeCheck className="size-3.5 text-primary" aria-hidden="true" />
            Free · No login · {MODELS.length} models from {PROVIDER_ORDER.length} providers
          </p>
          <h1 className="max-w-4xl text-balance text-4xl font-bold leading-[1.05] sm:text-6xl lg:text-7xl">
            Stop paying frontier prices for <span className="text-primary">simple work.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
            Describe your LLM workload. Get a line-by-line breakdown of cheaper models, caching,
            batch and routing savings, with every price sourced.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#calculator"
              className="inline-flex h-12 items-center rounded-md bg-primary px-6 text-base font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
            >
              Check my LLM bill
            </a>
            <Link
              to="/methodology"
              className="text-sm underline underline-offset-4 hover:text-primary"
            >
              See how the math works
            </Link>
          </div>
          <dl className="mt-12 grid max-w-3xl grid-cols-3 gap-4 border-t pt-6">
            {[
              ["80x", "price gap between the dearest and cheapest input token we track"],
              ["50%", "off at most providers for requests that can wait a day"],
              ["0", "AI in the math. Costs come from plain, tested code"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd>
                  <span className="tabular block text-2xl font-semibold text-foreground sm:text-3xl">
                    {value}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">
                    {label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="calculator" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Your workload</h2>
        <p className="mb-8 mt-2 text-muted-foreground">
          Add one line per job. Your entries stay in this browser until you ask for a report.
        </p>
        <Calculator />
      </section>

      <section className="border-y bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">
            Four levers, applied in order, never counted twice
          </h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Each saving is measured on what the previous step left behind, so the four always add up
            to exactly the gap between today's bill and the optimised one.
          </p>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LEVERS.map((lever, i) => (
              <li key={lever.name} className="rounded-xl border bg-card p-5">
                <div className="flex items-center justify-between">
                  <lever.icon className={`size-5 ${lever.color}`} aria-hidden="true" />
                  <span className="tabular text-sm text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{lever.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lever.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
            <Layers className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            Meterline's committed-capacity discount (assumed flat 20% off list) is shown separately,
            on top of what you can do yourself.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Models we price</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDER_ORDER.map((p) => (
            <li key={p} className="rounded-xl border bg-card p-5">
              <h3 className="text-base font-semibold">{PROVIDERS[p].name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {modelsByProvider(p)
                  .map((m) => m.name.replace(" (Groq)", ""))
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold sm:text-4xl">Questions</h2>
          <div className="mt-8 divide-y rounded-xl border bg-card">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none text-base font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span
                      className="tabular text-primary transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
