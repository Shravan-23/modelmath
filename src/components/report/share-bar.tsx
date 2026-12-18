import { Check, Link2 } from "lucide-react";
import { useState } from "react";

export function ShareBar({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const x = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const linkClass =
    "inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors hover:border-primary";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className={linkClass}
        onClick={() => {
          void navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? (
          <Check className="size-4 text-primary" aria-hidden="true" />
        ) : (
          <Link2 className="size-4" aria-hidden="true" />
        )}
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
      <a className={linkClass} href={x} target="_blank" rel="noreferrer">
        Share on X
      </a>
      <a className={linkClass} href={linkedin} target="_blank" rel="noreferrer">
        Share on LinkedIn
      </a>
    </div>
  );
}
