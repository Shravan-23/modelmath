import { Link } from "@tanstack/react-router";
import { PRICES_CHECKED_ON } from "@/lib/pricing/catalog";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          ModelMath is a free tool from Meterline, a fictional company created for a hiring
          assignment. Prices checked {PRICES_CHECKED_ON}.
        </p>
        <Link
          to="/methodology"
          className="shrink-0 underline underline-offset-4 hover:text-foreground"
        >
          How the math works
        </Link>
      </div>
    </footer>
  );
}
