import { format } from "date-fns";
import type { Interview } from "@/lib/types";
import { modeBoard, serviceStatus, type ServiceTone } from "@/lib/meta";
import { clock, cn, firstName } from "@/lib/utils";
import { useNow } from "@/hooks/misc";
import { LineBadge } from "../ui/bits";
import { SplitFlap } from "./SplitFlap";

const remarkStyle: Record<ServiceTone, string> = {
  ontime: "text-board-text",
  boarding: "text-board-amber animate-blink",
  live: "text-board-green",
  departed: "text-board-dim",
  cancelled: "text-board-red",
};

interface Props {
  interviews: Interview[];
  title?: string;
  subtitle?: string;
  onSelect?: (i: Interview) => void;
  /** Characters in the candidate column */
  nameCells?: number;
  className?: string;
  emptyText?: string;
  showClock?: boolean;
}

/** A departure board of interviews: time, candidate, line, panel, platform and live remarks */
export function DepartureBoard({ interviews, title = "Departures", subtitle = "Interviews today", onSelect, nameCells = 16, className, emptyText = "No services today", showClock = true }: Props) {
  const now = useNow(1000);
  return (
    <section className={cn("overflow-hidden rounded-md bg-board text-board-text shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]", className)} aria-label={`${title}: ${subtitle}`}>
      <header className="flex items-end justify-between gap-4 border-b border-white/10 px-4 pt-4 pb-3 sm:px-6">
        <div>
          <p className="sign text-3xl text-board-amber sm:text-4xl">{title}</p>
          <p className="sign-label mt-1 text-board-dim">{subtitle}</p>
        </div>
        {showClock && (
          <p className="sign text-3xl tabular-nums text-board-amber sm:text-4xl" aria-label="Current time">
            {format(now, "HH:mm")}
            <span className="text-board-dim">:{format(now, "ss")}</span>
          </p>
        )}
      </header>

      <div className="overflow-x-auto">
        {/* Fixed layout: every column but the candidate has a set width, so boards stacked on one page line up */}
        <table className="w-full min-w-[720px] table-fixed border-collapse text-left sm:min-w-[900px] xl:min-w-[1060px]">
          <thead>
            <tr className="sign-label text-board-dim">
              <th className="w-[140px] py-2 pl-4 font-bold sm:w-[150px] sm:pl-6">Time</th>
              <th className="py-2 font-bold">Candidate</th>
              <th className="w-[80px] py-2 font-bold">Line</th>
              <th className="hidden w-[170px] py-2 font-bold xl:table-cell">Panel</th>
              <th className="hidden w-[150px] py-2 font-bold sm:table-cell">Platform</th>
              <th className="w-[180px] py-2 pr-4 font-bold sm:pr-6">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {interviews.map((i, idx) => {
              const s = serviceStatus(i, now);
              return (
                <tr
                  key={i._id}
                  onClick={onSelect ? () => onSelect(i) : undefined}
                  className={cn("border-t border-white/[0.07] text-[17px] sm:text-[19px]", onSelect && "cursor-pointer hover:bg-white/[0.04]")}
                >
                  <td className="py-2 pl-4 sm:pl-6">
                    <SplitFlap text={clock(i.start)} length={5} delay={idx * 90} />
                  </td>
                  <td className="py-2 pr-3">
                    <SplitFlap text={i.candidate.name} length={nameCells} delay={idx * 90 + 60} />
                  </td>
                  <td className="py-2 pr-3">
                    <LineBadge type={i.type} className="h-6 min-w-9 text-base" />
                  </td>
                  <td className="hidden max-w-40 truncate py-2 pr-3 text-sm font-semibold text-board-dim uppercase xl:table-cell">
                    {i.interviewers.map((p) => firstName(p.name)).join(" + ") || "TBC"}
                  </td>
                  <td className="hidden py-2 pr-3 sm:table-cell">
                    <SplitFlap text={modeBoard(i.mode)} length={6} delay={idx * 90 + 120} className="text-[15px] sm:text-[16px]" />
                  </td>
                  <td className={cn("sign py-2 pr-4 text-xl whitespace-nowrap sm:pr-6 sm:text-2xl", remarkStyle[s.tone])}>{s.label}</td>
                </tr>
              );
            })}
            {interviews.length === 0 && (
              <tr className="border-t border-white/[0.07]">
                <td colSpan={6} className="px-4 py-8 sm:px-6">
                  <SplitFlap text={emptyText} length={Math.max(emptyText.length, 12)} className="text-[19px]" />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
