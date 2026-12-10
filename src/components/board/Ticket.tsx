import { useMemo } from "react";
import { cn } from "@/lib/utils";

/** A printed interview ticket: red header, details, perforation and a stub with a barcode */
export function Ticket({ rows, title = "Interview ticket", reference = "PANELDAY", className }: { rows: [string, string][]; title?: string; reference?: string; className?: string }) {
  // Bars derived from the reference so each ticket has its own, stable "barcode"
  const bars = useMemo(() => [...(reference + "panelday")].slice(0, 16).map((ch, i) => ((ch.charCodeAt(0) * (i + 3)) % 4) + 1), [reference]);
  return (
    <div className={cn("relative mx-auto flex w-full max-w-md overflow-hidden rounded-md border border-line bg-surface text-fg shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45)]", className)}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between bg-signal px-4 py-2 text-white">
          <span className="sign text-xl">{title}</span>
          <span className="sign-label">Single</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="sign-label text-subtle">{k}</dt>
              <dd className="mt-0.5 truncate font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative flex w-20 shrink-0 flex-col items-center justify-between border-l-2 border-dashed border-line py-4">
        <span className="absolute -top-3 -left-3 size-6 rounded-full bg-bg" />
        <span className="absolute -bottom-3 -left-3 size-6 rounded-full bg-bg" />
        <span className="sign text-xl [writing-mode:vertical-rl]">Admit one</span>
        <div className="flex h-12 items-stretch gap-[2px]" aria-hidden>
          {bars.map((w, i) => (
            <span key={i} className="bg-fg" style={{ width: w }} />
          ))}
        </div>
      </div>
    </div>
  );
}
