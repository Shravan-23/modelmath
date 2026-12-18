import { Download } from "lucide-react";
import { deliverFile } from "@/lib/download";

export function DownloadSummary({ markdown, filename }: { markdown: string; filename: string }) {
  return (
    <button
      type="button"
      className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors hover:border-primary"
      onClick={() => {
        void deliverFile(new Blob([markdown], { type: "text/markdown;charset=utf-8" }), filename);
      }}
    >
      <Download className="size-4" aria-hidden="true" />
      Download summary
    </button>
  );
}
