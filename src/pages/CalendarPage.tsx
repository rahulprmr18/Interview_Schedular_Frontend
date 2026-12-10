import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { addDays, endOfDay, format, getISOWeek, isSameMonth, parseISO, startOfDay, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useShell } from "@/context/shell";
import { useInterviews, useMoveInterview } from "@/hooks/data";
import { useDocumentTitle, useShortcuts } from "@/hooks/misc";
import { TYPES } from "@/lib/meta";
import { cn, dateInput } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd, LineBadge } from "@/components/ui/bits";
import { WeekCalendar } from "@/components/calendar/WeekCalendar";

type View = "week" | "workweek" | "day";
const VIEWS: { id: View; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "workweek", label: "Mon–Fri" },
  { id: "day", label: "Day" },
];

export default function CalendarPage() {
  const { user } = useAuth();
  const shell = useShell();
  const [params, setParams] = useSearchParams();
  const isNarrow = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const view = (params.get("view") as View) || (isNarrow ? "day" : "week");
  const dateParam = params.get("date");
  const anchor = dateParam ? parseISO(dateParam) : new Date();
  const anchorTime = startOfDay(anchor).getTime();
  useDocumentTitle("Timetable");

  const days = useMemo(() => {
    if (view === "day") return [startOfDay(anchor)];
    const monday = startOfWeek(anchor, { weekStartsOn: 1 });
    return Array.from({ length: view === "workweek" ? 5 : 7 }, (_, i) => addDays(monday, i));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, anchorTime]);

  const from = days[0];
  const to = endOfDay(days[days.length - 1]);
  const { data: interviews = [], isFetching } = useInterviews({ from: from.toISOString(), to: to.toISOString() });
  const move = useMoveInterview();

  const go = (next: { view?: View; date?: Date }) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (next.view) n.set("view", next.view);
        if (next.date) n.set("date", dateInput(next.date));
        return n;
      },
      { replace: true }
    );
  const step = view === "day" ? 1 : 7;

  const shortcuts = useMemo(
    () => ({
      t: () => go({ date: new Date() }),
      arrowleft: () => go({ date: addDays(anchor, -step) }),
      arrowright: () => go({ date: addDays(anchor, step) }),
      w: () => go({ view: "week" }),
      d: () => go({ view: "day" }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anchorTime, step]
  );
  useShortcuts(shortcuts);

  const first = days[0];
  const last = days[days.length - 1];
  const title =
    view === "day" ? format(first, "EEEE d MMMM") : isSameMonth(first, last) ? format(first, "MMMM yyyy") : `${format(first, "MMM")} – ${format(last, "MMM yyyy")}`;
  const running = interviews.filter((i) => i.status !== "cancelled").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-end gap-x-6 gap-y-3 border-b border-line bg-surface px-4 pt-4 pb-3 sm:px-6">
        <div className="mr-auto">
          <p className="sign-label text-signal">
            Timetable · week {getISOWeek(first)}
          </p>
          <h1 className="sign mt-1 text-4xl sm:text-5xl">{title}</h1>
        </div>
        <p className="sign-label hidden text-muted sm:block">
          {running} {running === 1 ? "service" : "services"}
          {isFetching && " · updating"}
        </p>
        <div className="flex items-center gap-1">
          <Button size="sm" onClick={() => go({ date: new Date() })} title="Today (T)">
            Today
          </Button>
          <Button size="icon" variant="ghost" onClick={() => go({ date: addDays(anchor, -step) })} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => go({ date: addDays(anchor, step) })} aria-label="Next">
            <ChevronRight />
          </Button>
        </div>
        <div className="flex overflow-hidden rounded-[4px] border border-fg" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => go({ view: v.id })}
              aria-pressed={view === v.id}
              className={cn("h-8 px-3 text-[13px] font-semibold transition-colors [&+&]:border-l [&+&]:border-fg", view === v.id ? "bg-fg text-bg" : "text-fg hover:bg-surface-2")}
            >
              {v.label}
            </button>
          ))}
        </div>
      </header>

      <WeekCalendar
        className="min-h-0 flex-1 bg-surface"
        days={days}
        interviews={interviews}
        availability={user?.availability}
        onCreate={(start, end) => shell.newInterview(start, end)}
        onOpen={shell.openInterview}
        onMove={(i, start, end) => move.mutate({ id: i._id, start: start.toISOString(), end: end.toISOString() })}
      />

      <footer className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1.5 border-t-2 border-rule bg-surface px-4 py-2 text-xs sm:px-6">
        <span className="sign-label text-subtle">Lines</span>
        {TYPES.map((t) => (
          <span key={t.id} className="inline-flex items-center gap-1.5 font-medium">
            <LineBadge type={t.id} /> {t.label}
          </span>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 text-muted md:inline-flex">
          Drag on the grid to schedule · drag a block to move it · <Kbd>?</Kbd> shortcuts
        </span>
      </footer>
    </div>
  );
}
