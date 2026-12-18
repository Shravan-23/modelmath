import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { SPEND_BANDS, saveLeadFn } from "@/lib/reports.functions";

interface Props {
  reportId: string;
  kind: "report" | "call" | "price_alert";
  title: string;
  description: string;
  cta: string;
  success: string;
  /** Show the optional role and spend-band fields. */
  detailed?: boolean;
  emphasised?: boolean;
}

export function LeadForm({
  reportId,
  kind,
  title,
  description,
  cta,
  success,
  detailed,
  emphasised,
}: Props) {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = useServerFn(saveLeadFn);
  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          reportId,
          kind,
          email: email.trim(),
          ...(company.trim() ? { company: company.trim() } : {}),
          ...(role.trim() ? { role: role.trim() } : {}),
          ...(SPEND_BANDS.includes(spendBand as (typeof SPEND_BANDS)[number])
            ? { spendBand: spendBand as (typeof SPEND_BANDS)[number] }
            : {}),
        },
      }),
    onSuccess: (result) => setError(result.ok ? null : result.message),
    onError: () => setError("We couldn't save that. Check the email address and try again."),
  });

  const done = mutation.isSuccess && mutation.data.ok;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={`rounded-2xl border p-5 sm:p-6 ${emphasised ? "border-primary/60 bg-primary/5 shadow-glow" : "bg-card"}`}
    >
      <h2 id={`${uid}-title`} className="text-xl font-bold">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>

      {done ? (
        <p role="status" className="mt-4 flex items-start gap-2 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {success}
        </p>
      ) : (
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            mutation.mutate();
          }}
        >
          <div className={detailed ? "" : "sm:col-span-1"}>
            <label htmlFor={`${uid}-email`} className="mb-1.5 block text-sm font-medium">
              Work email
            </label>
            <input
              id={`${uid}-email`}
              type="email"
              required
              autoComplete="email"
              maxLength={254}
              className="field"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${uid}-company`} className="mb-1.5 block text-sm font-medium">
              Company <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id={`${uid}-company`}
              autoComplete="organization"
              maxLength={100}
              className="field"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
          {detailed && (
            <>
              <div>
                <label htmlFor={`${uid}-role`} className="mb-1.5 block text-sm font-medium">
                  Role <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id={`${uid}-role`}
                  autoComplete="organization-title"
                  maxLength={60}
                  className="field"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor={`${uid}-band`} className="mb-1.5 block text-sm font-medium">
                  Monthly LLM spend{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <select
                  id={`${uid}-band`}
                  className="field"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  {SPEND_BANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {mutation.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {cta}
            </button>
            <p role="alert" className="mt-2 text-sm text-destructive empty:hidden">
              {error}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Your email and company stay private. They never appear on the shared report.
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
