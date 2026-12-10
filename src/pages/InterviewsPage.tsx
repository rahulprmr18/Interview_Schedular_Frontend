import { useDeferredValue, useMemo, useState } from "react";
import { format, isSameDay } from "date-fns";
import { ChevronRight, Inbox, Search } from "lucide-react";
import { useShell } from "@/context/shell";
import { useInterviews, useTeam } from "@/hooks/data";
import { useDocumentTitle } from "@/hooks/misc";
import { TYPES } from "@/lib/meta";
import type { Interview } from "@/lib/types";
import { clock, cn, dayLabel } from "@/lib/utils";
import { AvatarStack, Empty, Skeleton, StatusTag, TypeTag } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";

type Tab = "upcoming" | "feedback" | "past" | "cancelled";

const needsFeedback = (i: Interview, now: number) => new Date(i.end).getTime() < now && (i.status === "scheduled" || (i.status === "completed" && !i.feedback));

const TABS: { id: Tab; label: string; test: (i: Interview, now: number) => boolean; order: 1 | -1 }[] = [
  { id: "upcoming", label: "Upcoming", test: (i, now) => i.status === "scheduled" && new Date(i.end).getTime() >= now, order: 1 },
  { id: "feedback", label: "Feedback due", test: needsFeedback, order: -1 },
  { id: "past", label: "Past", test: (i, now) => i.status !== "cancelled" && new Date(i.end).getTime() < now, order: -1 },
  { id: "cancelled", label: "Cancelled", test: (i) => i.status === "cancelled", order: -1 },
];

const selectClass = "h-9 rounded-lg border border-line bg-surface px-3 pr-8 text-sm text-fg hover:border-subtle focus:border-fg focus:outline-none";

export default function InterviewsPage() {
  useDocumentTitle("Interviews");
  const shell = useShell();
  const { data: all, isLoading } = useInterviews({});
  const { data: team = [] } = useTeam();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [person, setPerson] = useState("");
  const q = useDeferredValue(search.trim().toLowerCase());
  const [now] = useState(() => Date.now());

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, (all ?? []).filter((i) => t.test(i, now)).length])), [all, now]);

  const rows = useMemo(() => {
    const t = TABS.find((x) => x.id === tab)!;
    return (all ?? [])
      .filter((i) => t.test(i, now))
      .filter((i) => !type || i.type === type)
      .filter((i) => !person || i.interviewers.some((p) => p._id === person))
      .filter((i) => !q || `${i.candidate.name} ${i.candidate.email} ${i.role}`.toLowerCase().includes(q))
      .sort((a, b) => (new Date(a.start).getTime() - new Date(b.start).getTime()) * t.order);
  }, [all, tab, type, person, q, now]);

  // Group consecutive rows by calendar day
  const groups = useMemo(() => {
    const out: { day: Date; items: Interview[] }[] = [];
    for (const i of rows) {
      const d = new Date(i.start);
      const last = out[out.length - 1];
      if (last && isSameDay(last.day, d)) last.items.push(i);
      else out.push({ day: d, items: [i] });
    }
    return out;
  }, [rows]);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Interviews</h1>
            <p className="mt-1 text-sm text-muted">Every interview in your workspace, newest decisions first where it matters.</p>
          </div>
          <Button variant="primary" onClick={() => shell.newInterview()}>
            New interview
          </Button>
        </div>

        <div className="mt-6 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("-mb-px flex h-10 items-center gap-2 border-b-2 px-3 text-sm whitespace-nowrap transition-colors", tab === t.id ? "border-fg font-medium text-fg" : "border-transparent text-muted hover:text-fg")}
            >
              {t.label}
              <span className={cn("rounded px-1.5 font-mono text-[11px] tnum", t.id === "feedback" && counts[t.id] ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted")}>{counts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, email or role"
              aria-label="Search interviews"
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-sm placeholder:text-subtle hover:border-subtle focus:border-fg focus:outline-none"
            />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)} className={selectClass} aria-label="Type">
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <select value={person} onChange={(e) => setPerson(e.target.value)} className={selectClass} aria-label="Interviewer">
            <option value="">Anyone on the panel</option>
            {team.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <Empty icon={<Inbox />} title={tab === "feedback" ? "No scorecards waiting" : "Nothing here"}>
              {tab === "feedback" ? "Every finished interview has feedback. Nice." : q || type || person ? "Try clearing the filters." : "Schedule an interview to see it listed here."}
            </Empty>
          ) : (
            <div className="space-y-6">
              {groups.map((g) => (
                <section key={g.day.toISOString()}>
                  <h2 className="mb-2 flex items-baseline gap-2 font-sans text-sm font-semibold tracking-normal">
                    {dayLabel(g.day)}
                    <span className="font-mono text-xs font-normal text-subtle">{format(g.day, "d MMM yyyy")}</span>
                  </h2>
                  <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                    {g.items.map((i) => (
                      <li key={i._id}>
                        <button onClick={() => shell.openInterview(i)} className="group grid w-full grid-cols-[4.5rem_1fr_auto] items-center gap-4 px-4 py-3 text-left hover:bg-surface-2/60 sm:grid-cols-[4.5rem_8.5rem_1fr_auto_auto]">
                          <span className="font-mono text-sm tnum">
                            {clock(i.start)}
                            <span className="block text-[11px] text-subtle">{clock(i.end)}</span>
                          </span>
                          <span className="hidden sm:block">
                            <TypeTag type={i.type} />
                          </span>
                          <span className="min-w-0">
                            <span className={cn("block truncate font-medium", i.status === "cancelled" && "line-through")}>{i.candidate.name}</span>
                            <span className="block truncate text-xs text-muted">{i.role || i.candidate.email || "No role"}</span>
                          </span>
                          <span className="hidden sm:block">
                            <AvatarStack people={i.interviewers} />
                          </span>
                          <span className="flex items-center gap-2">
                            <StatusTag interview={i} />
                            <ChevronRight className="size-4 text-subtle transition group-hover:translate-x-0.5" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
