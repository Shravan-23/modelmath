import { Link } from "@tanstack/react-router";
import { LogoMark } from "./logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="ModelMath home">
          <LogoMark className="size-8 shrink-0" />
          <span className="font-display text-lg font-semibold tracking-tight">ModelMath</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">by Meterline</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            to="/methodology"
            className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            activeProps={{ className: "text-foreground" }}
          >
            Methodology
          </Link>
          <Link
            to="/"
            hash="calculator"
            className="whitespace-nowrap rounded-md bg-primary px-3.5 py-2 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Check my bill
          </Link>
        </nav>
      </div>
    </header>
  );
}
