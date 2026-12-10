import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { addDays, addMinutes, format, isSameDay, parseISO, startOfWeek } from "date-fns";
import { ArrowLeft, CalendarPlus, SearchX } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { bookingLinks } from "@/lib/calendar-links";
import type { PublicHost } from "@/lib/types";
import { clock, cn, localTimeZone, minutesLabel } from "@/lib/utils";
import { useDocumentTitle, useNow } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { Logo, Spinner, StationClock } from "@/components/ui/bits";
import { Ticket } from "@/components/board/Ticket";

interface Booking {
  id: string;
  start: string;
  end: string;
  host: string;
  with: string;
}

const STEPS = ["Day", "Departure", "Passenger"];

/** Candidate-facing "ticket office": pick a day, a departure time, then your details */
export default function BookingPage() {
  const { slug = "" } = useParams();
  const tz = localTimeZone();
  const now = useNow(1000);
  const host = useQuery({ queryKey: ["public", slug], queryFn: () => api<{ host: PublicHost }>(`/public/${slug}`), retry: false });
  const [duration, setDuration] = useState<number | null>(null);
  const length = duration ?? host.data?.host.durations[0] ?? 30;
  const days = useQuery({
    queryKey: ["public", slug, "days", length],
    queryFn: () => api<{ days: { date: string; available: number }[] }>(`/public/${slug}/days`, { query: { duration: length } }),
    enabled: host.isSuccess,
  });
  const [picked, setPicked] = useState<string | null>(null);
  const firstOpen = days.data?.days.find((d) => d.available > 0)?.date ?? null;
  const date = picked ?? firstOpen;
  const slots = useQuery({
    queryKey: ["public", slug, "slots", date, length],
    queryFn: () => api<{ slots: string[] }>(`/public/${slug}/slots`, { query: { date, duration: length } }),
    enabled: Boolean(date),
  });
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "", notes: "" });
  const [done, setDone] = useState<Booking | null>(null);
  useDocumentTitle(host.data ? `Book a time with ${host.data.host.name}` : "Book a time");

  const book = useMutation({
    mutationFn: () => api<{ booking: Booking }>(`/public/${slug}/book`, { method: "POST", body: { ...form, start: slot, duration: length } }),
    onSuccess: ({ booking }) => setDone(booking),
    onError: () => {
      // The slot may have been taken meanwhile: refresh what's free
      slots.refetch();
      days.refetch();
    },
  });

  const available = useMemo(() => new Map(days.data?.days.map((d) => [d.date, d.available])), [days.data]);
  const grid = useMemo(() => {
    if (!days.data?.days.length) return [];
    const start = startOfWeek(parseISO(days.data.days[0].date), { weekStartsOn: 1 });
    return Array.from({ length: 28 }, (_, i) => addDays(start, i));
  }, [days.data]);

  if (host.isLoading)
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );

  if (host.isError || !host.data)
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <SearchX className="size-8 text-subtle" />
        <h1 className="sign text-5xl">This booking link doesn't exist</h1>
        <p className="text-muted">Check the link you were sent, or ask the recruiter for a new one.</p>
      </div>
    );

  const h = host.data.host;
  const selectedDay = date ? parseISO(date) : null;
  const step = done ? 3 : slot ? 2 : date ? 1 : 0;

  return (
    <div className="min-h-dvh">
      <header className="bg-[#111] text-white dark:bg-black">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <span className="sign text-2xl">Ticket office</span>
          <span className="flex items-center gap-2" aria-hidden>
            <StationClock size={24} light />
            <span className="sign text-xl tabular-nums">{format(now, "HH:mm")}</span>
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="sign-label text-signal">{h.name}</p>
        <h1 className="sign mt-1 text-5xl sm:text-6xl">Book an interview</h1>
        {h.intro && <p className="mt-3 max-w-xl text-muted">{h.intro}</p>}

        {/* Progress like a route strip */}
        <ol className="mt-8 flex items-center gap-0" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2 last:flex-none">
              <span className={cn("sign flex size-8 items-center justify-center rounded-full border-[3px] text-base", i <= step ? "border-signal bg-signal text-white" : "border-line bg-surface text-subtle")}>
                {i + 1}
              </span>
              <span className={cn("sign-label", i <= step ? "text-fg" : "text-subtle")}>{s}</span>
              {i < STEPS.length - 1 && <span className={cn("mx-3 h-[3px] flex-1", i < step ? "bg-signal" : "bg-line")} />}
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-md border-2 border-rule bg-surface">
          {done ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <p className="sign-label text-ok">Booking confirmed</p>
              <h2 className="sign mt-2 text-5xl">You're on board.</h2>
              <p className="mt-2 text-muted">{done.host} will send the video link before the call.</p>
              <Ticket
                className="mt-8"
                reference={done.id}
                rows={[
                  ["Passenger", form.name],
                  ["With", done.with],
                  ["Date", format(new Date(done.start), "EEE d MMM")],
                  ["Departs", clock(done.start)],
                  ["Arrives", clock(done.end)],
                  ["Platform", "Video call"],
                ]}
              />
              <a href={bookingLinks(done).google} target="_blank" rel="noreferrer" className="mt-8 inline-flex h-11 items-center gap-2 rounded-[4px] bg-fg px-5 text-sm font-semibold text-bg hover:opacity-90">
                <CalendarPlus className="size-4" /> Add to Google Calendar
              </a>
            </div>
          ) : slot ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                book.mutate();
              }}
              className="mx-auto max-w-md space-y-4 p-6"
            >
              <button type="button" onClick={() => setSlot(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
                <ArrowLeft className="size-4" /> Choose another departure
              </button>
              <div className="rounded-[4px] bg-board px-4 py-3 text-board-text">
                <p className="sign text-3xl text-board-amber">
                  {format(new Date(slot), "EEE d MMM")} · {clock(slot)}
                </p>
                <p className="sign-label mt-1 text-board-dim">
                  {minutesLabel(length)} with {h.name}
                </p>
              </div>
              <Input label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required data-autofocus autoComplete="name" />
              <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" />
              <Input label="Role you're applying for" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Optional" />
              <Textarea label="Anything we should know?" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
              {book.isError && <p className="rounded-[4px] bg-danger-soft px-3 py-2.5 text-sm text-danger">{errorMessage(book.error)}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" loading={book.isPending}>
                Confirm booking
              </Button>
            </form>
          ) : (
            <div className="grid md:grid-cols-[1fr_300px]">
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="sign text-3xl">Pick a day</h2>
                  {h.durations.length > 1 && (
                    <div className="flex overflow-hidden rounded-[4px] border border-fg" role="group" aria-label="Length">
                      {h.durations.map((d) => (
                        <button
                          key={d}
                          onClick={() => {
                            setDuration(d);
                            setSlot(null);
                          }}
                          aria-pressed={d === length}
                          className={cn("h-8 px-3 text-[13px] font-semibold [&+&]:border-l [&+&]:border-fg", d === length ? "bg-fg text-bg" : "hover:bg-surface-2")}
                        >
                          {d} min
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {days.isLoading ? (
                  <div className="mt-8 flex justify-center">
                    <Spinner />
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i} className="sign-label pb-1 text-subtle">
                        {d}
                      </span>
                    ))}
                    {grid.map((d) => {
                      const key = format(d, "yyyy-MM-dd");
                      const n = available.get(key) ?? 0;
                      const active = selectedDay && isSameDay(d, selectedDay);
                      return (
                        <button
                          key={key}
                          disabled={!n}
                          onClick={() => setPicked(key)}
                          aria-pressed={Boolean(active)}
                          aria-label={`${format(d, "EEEE d MMMM")}, ${n} departures`}
                          className={cn(
                            "sign relative aspect-square rounded-[4px] text-2xl transition-colors",
                            active ? "bg-signal text-white" : n ? "bg-surface-2 hover:bg-fg hover:text-bg" : "hatch text-subtle/60"
                          )}
                        >
                          {format(d, "d")}
                        </button>
                      );
                    })}
                  </div>
                )}
                {days.data && !firstOpen && <p className="mt-4 text-sm text-muted">No departures in the next three weeks. Please check back later.</p>}
                <p className="mt-4 text-xs text-subtle">Times shown in {tz.replace(/_/g, " ")}.</p>
              </div>

              {/* Departure times on a small board */}
              <div className="bg-board p-5 text-board-text md:rounded-r-[4px]">
                <p className="sign text-2xl text-board-amber">{selectedDay ? format(selectedDay, "EEE d MMM") : "Departures"}</p>
                <p className="sign-label mt-1 text-board-dim">{minutesLabel(length)} video call</p>
                <ul className="mt-4 max-h-80 space-y-1 overflow-y-auto pr-1">
                  {slots.isLoading && <Spinner className="mx-auto block border-white/20 border-t-board-amber" />}
                  {slots.data?.slots.map((s) => (
                    <li key={s}>
                      <button onClick={() => setSlot(s)} className="flex w-full items-center justify-between rounded-[3px] border border-white/10 px-3 py-2 text-left hover:border-board-amber hover:bg-white/5">
                        <span className="sign text-2xl">{clock(s)}</span>
                        <span className="sign-label text-board-dim">→ {clock(addMinutes(new Date(s), length))}</span>
                        <span className="sign-label text-board-green">On time</span>
                      </button>
                    </li>
                  ))}
                  {slots.data && slots.data.slots.length === 0 && <li className="sign-label py-4 text-board-red">Fully booked</li>}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
      <Link to="/" className="mx-auto mb-10 flex w-fit items-center gap-2 text-xs text-subtle hover:text-fg">
        Scheduling by <Logo />
      </Link>
    </div>
  );
}
