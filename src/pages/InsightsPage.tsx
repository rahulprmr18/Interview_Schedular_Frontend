import { format, parseISO } from "date-fns";
import { BarChart3 } from "lucide-react";
import { useShell } from "@/context/shell";
import { useInsights } from "@/hooks/data";
import { useDocumentTitle } from "@/hooks/misc";
import { DECISIONS, TYPES } from "@/lib/meta";
import { clock, cn, dayLabel, plural } from "@/lib/utils";
import { AvatarStack, Empty, Skeleton, TypeTag } from "@/components/ui/bits";

function Kpi({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: string; tone?: "warn" }) {
  return (
    <div className="border-line p-5 [&:not(:first-child)]:border-t sm:[&:not(:first-child)]:border-t-0 sm:[&:not(:first-child)]:border-l">
      <p className="text-[13px] text-muted">{label}</p>
      <p className={cn("mt-2 font-display text-4xl leading-none font-bold tnum", tone === "warn" && "text-warn")}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-subtle">{sub}</p>}
    </div>
  );
}

function Card({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface p-5", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {sub && <p className="text-sm text-muted">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function InsightsPage() {
  useDocumentTitle("Insights");
  const shell = useShell();
  const { data, isLoading } = useInsights();

  if (isLoading || !data)
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8 sm:px-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-28" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );

  const maxDay = Math.max(1, ...data.perDay.map((d) => d.count));
  const busiest = data.perDay.reduce((a, b) => (b.count > a.count ? b : a), data.perDay[0]);
  const ticks = Array.from(new Set([0, Math.ceil(maxDay / 2), maxDay]));
  const maxLoad = Math.max(1, ...data.load.map((l) => l.minutes));
  const totalDecisions = Object.values(data.decisions).reduce((a, b) => a + b, 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight">Insights</h1>
        <p className="mt-1 text-sm text-muted">The week ahead and how recent interviews went. Times in {data.timezone.replace(/_/g, " ")}.</p>

        <div className="mt-6 grid overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-5">
          <Kpi label="Today" value={data.today} sub={plural(data.today, "interview")} />
          <Kpi label="Next 7 days" value={data.week.count} sub={`${data.week.hours} h of panel time`} />
          <Kpi label="Feedback due" value={data.awaitingFeedback} sub="finished, no scorecard" tone={data.awaitingFeedback ? "warn" : undefined} />
          <Kpi label="Show rate" value={data.last30.showRate === null ? "–" : `${data.last30.showRate}%`} sub={`last 30 days · ${plural(data.last30.noShows, "no-show")}`} />
          <Kpi label="Avg. rating" value={data.averageRating ?? "–"} sub="across scorecards, out of 5" />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card title="Next 7 days" sub={busiest.count ? `Busiest: ${dayLabel(parseISO(busiest.date))} with ${plural(busiest.count, "interview")}` : "Nothing booked yet"}>
            <div className="grid grid-cols-[1.5rem_1fr] gap-2">
              <div className="relative h-48 font-mono text-[10px] text-subtle tnum" aria-hidden>
                {ticks.map((t) => (
                  <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / maxDay) * 100}%`, transform: "translateY(50%)" }}>
                    {t}
                  </span>
                ))}
              </div>
              <div>
                <div className="relative flex h-48 items-end justify-around border-b border-subtle/60" role="img" aria-label="Interviews per day for the next 7 days">
                  {ticks.slice(1).map((t) => (
                    <span key={t} className="pointer-events-none absolute inset-x-0 border-t border-grid" style={{ bottom: `${(t / maxDay) * 100}%` }} />
                  ))}
                  {data.perDay.map((d) => (
                    <div key={d.date} className="group relative flex h-full w-10 items-end justify-center">
                      <div
                        className="w-6 rounded-t bg-[var(--chart-bar)] transition-opacity group-hover:opacity-80"
                        style={{ height: d.count ? `${(d.count / maxDay) * 100}%` : 0 }}
                      />
                      {d === busiest && d.count > 0 && (
                        <span className="absolute font-mono text-xs font-medium" style={{ bottom: `calc(${(d.count / maxDay) * 100}% + 4px)` }}>
                          {d.count}
                        </span>
                      )}
                      <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md border border-line bg-surface px-2 py-1 text-xs whitespace-nowrap shadow-lg group-hover:block">
                        {plural(d.count, "interview")} · {Math.round((d.minutes / 60) * 10) / 10} h
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-around pt-2">
                  {data.perDay.map((d) => (
                    <span key={d.date} className="w-10 text-center text-xs text-muted">
                      {format(parseISO(d.date), "EEE")}
                      <span className="block font-mono text-[10px] text-subtle">{format(parseISO(d.date), "d")}</span>
                    </span>
                  ))}
                </div>
                <table className="sr-only">
                  <caption>Interviews per day</caption>
                  <tbody>
                    {data.perDay.map((d) => (
                      <tr key={d.date}>
                        <th>{d.date}</th>
                        <td>{d.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>

          <Card title="Panel load" sub="Hours each interviewer spends interviewing this week">
            {data.load.length === 0 ? (
              <p className="text-sm text-muted">Add interviewers on the Team page.</p>
            ) : (
              <ul className="space-y-3.5">
                {data.load.map((l) => (
                  <li key={l.id} title={`${plural(l.count, "interview")}`}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span>{l.name}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-2.5 flex-1">
                        <div className="h-full rounded-r bg-[var(--chart-bar)]" style={{ width: `${(l.minutes / maxLoad) * 100}%`, minWidth: l.minutes ? 4 : 0 }} />
                      </div>
                      <span className="w-12 text-right font-mono text-xs tnum">{Math.round((l.minutes / 60) * 10) / 10} h</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card title="Hiring signal" sub={totalDecisions ? `${plural(totalDecisions, "scorecard")} so far` : "Scorecards will show up here"}>
            {totalDecisions === 0 ? (
              <p className="text-sm text-muted">Open a finished interview and leave a scorecard.</p>
            ) : (
              <>
                <div className="flex h-7 gap-0.5 overflow-hidden rounded" role="img" aria-label="Scorecard recommendations">
                  {DECISIONS.map((d) => {
                    const n = data.decisions[d.id];
                    if (!n) return null;
                    const share = Math.round((n / totalDecisions) * 100);
                    const darkText = d.id === "no_hire" || d.id === "hire";
                    return (
                      <div key={d.id} className="flex items-center rounded px-2 text-xs font-semibold" style={{ width: `${(n / totalDecisions) * 100}%`, background: d.color, color: darkText ? "#0d0d0b" : "#fff" }} title={`${d.label}: ${n}`}>
                        {share >= 12 && `${share}%`}
                      </div>
                    );
                  })}
                </div>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
                  {DECISIONS.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 text-sm">
                      <span className="size-2.5 rounded-sm" style={{ background: d.color }} />
                      {d.label}
                      <span className="ml-auto font-mono text-xs text-muted tnum">{data.decisions[d.id]}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card title="This week by type">
            <ul className="space-y-2">
              {TYPES.map((t) => (
                <li key={t.id} className="flex items-center justify-between">
                  <TypeTag type={t.id} />
                  <span className="font-mono text-sm tnum">{data.byType[t.id] ?? 0}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card title="Coming up" className="mt-4">
          {data.next.length === 0 ? (
            <Empty icon={<BarChart3 />} title="No upcoming interviews">
              Drag on the calendar to schedule one.
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {data.next.map((i) => (
                <li key={i._id}>
                  <button onClick={() => shell.openInterview(i)} className="flex w-full items-center gap-4 py-3 text-left hover:opacity-80">
                    <span className="w-28 shrink-0 text-sm">
                      {dayLabel(i.start)}
                      <span className="block font-mono text-xs text-muted">{clock(i.start)}</span>
                    </span>
                    <TypeTag type={i.type} className="hidden sm:inline-flex" />
                    <span className="min-w-0 flex-1 truncate font-medium">{i.candidate.name}</span>
                    <AvatarStack people={i.interviewers} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
