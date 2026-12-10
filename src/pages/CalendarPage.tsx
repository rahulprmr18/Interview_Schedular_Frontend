import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { addDays, endOfDay, format, isSameMonth, parseISO, startOfDay, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useShell } from "@/context/shell";
import { useInterviews, useMoveInterview } from "@/hooks/data";
import { useDocumentTitle, useShortcuts } from "@/hooks/misc";
import { TYPES, typeStyle } from "@/lib/meta";
import { cn, dateInput } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/bits";
import { WeekCalendar } from "@/components/calendar/WeekCalendar";

type View = "week" | "workweek" | "day";
const VIEWS: { id: View; label: string; key: string }[] = [
  { id: "week", label: "Week", key: "W" },
  { id: "workweek", label: "Mon–Fri", key: "" },
  { id: "day", label: "Day", key: "D" },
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
  useDocumentTitle("Calendar");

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
    view === "day"
      ? format(first, "EEEE d MMMM")
      : isSameMonth(first, last)
        ? format(first, "MMMM yyyy")
        : `${format(first, "MMM")} – ${format(last, "MMM yyyy")}`;

  const scheduled = interviews.filter((i) => i.status !== "cancelled").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-3 sm:px-6">
        <div className="mr-auto flex items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <span className="hidden font-mono text-xs text-muted sm:inline">
            {scheduled} {scheduled === 1 ? "interview" : "interviews"}
            {isFetching && " · syncing"}
          </span>
        </div>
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
        <div className="flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => go({ view: v.id })}
              aria-pressed={view === v.id}
              className={cn("flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors", view === v.id ? "bg-fg text-bg" : "text-muted hover:text-fg")}
            >
              {v.label}
              {v.key && <span className={cn("hidden font-mono text-[10px] opacity-60 xl:inline")}>{v.key}</span>}
            </button>
          ))}
        </div>
        <Button variant="primary" size="sm" className="hidden sm:inline-flex" onClick={() => shell.newInterview()}>
          <Plus /> New
        </Button>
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

      <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line px-4 py-2 text-xs text-muted sm:px-6">
        {TYPES.map((t) => (
          <span key={t.id} className="inline-flex items-center gap-1.5" style={typeStyle(t.id)}>
            <span className="size-2.5 rounded-sm border-l-2 border-[var(--edge)] bg-[var(--fill)]" />
            <span className="text-muted">{t.label}</span>
          </span>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 md:inline-flex">
          Drag on the grid to schedule · drag a block to move it · <Kbd>?</Kbd> for shortcuts
        </span>
      </footer>
    </div>
  );
}
