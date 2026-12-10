import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { addDays, format, isSameDay, parseISO, startOfWeek } from "date-fns";
import { ArrowLeft, CalendarCheck, CalendarPlus, Clock, Globe, SearchX } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { bookingLinks } from "@/lib/calendar-links";
import type { PublicHost } from "@/lib/types";
import { clock, cn, initials, localTimeZone, minutesLabel } from "@/lib/utils";
import { useDocumentTitle } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { Logo, Spinner } from "@/components/ui/bits";

interface Booking {
  id: string;
  start: string;
  end: string;
  host: string;
  with: string;
}

export default function BookingPage() {
  const { slug = "" } = useParams();
  const tz = localTimeZone();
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
      // The slot may have been taken in the meantime: refresh what's free
      slots.refetch();
      days.refetch();
    },
  });

  const available = useMemo(() => new Map(days.data?.days.map((d) => [d.date, d.available])), [days.data]);
  const grid = useMemo(() => {
    if (!days.data?.days.length) return [];
    const first = parseISO(days.data.days[0].date);
    const start = startOfWeek(first, { weekStartsOn: 1 });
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
      <div className="graph flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <SearchX className="size-8 text-subtle" />
        <h1 className="text-2xl font-bold">This booking link doesn't exist</h1>
        <p className="text-muted">Check the link you were sent, or ask the recruiter for a new one.</p>
      </div>
    );

  const h = host.data.host;
  const selectedDay = date ? parseISO(date) : null;

  return (
    <div className="graph min-h-dvh px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_-40px_rgb(13_13_11/0.35)] lg:grid lg:grid-cols-[300px_1fr]">
        {/* Host */}
        <aside className="border-b border-line p-6 lg:border-r lg:border-b-0">
          <span className="flex size-12 items-center justify-center rounded-xl bg-lime font-display text-lg font-bold text-[#0d0d0b]">{initials(h.name)}</span>
          <p className="mt-4 text-sm text-muted">{h.name}</p>
          <h1 className="mt-1 text-2xl leading-tight font-bold">Book an interview</h1>
          {h.intro && <p className="mt-3 text-sm leading-relaxed text-muted">{h.intro}</p>}
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5 text-muted">
              <Clock className="size-4" /> {minutesLabel(length)}, video call
            </li>
            <li className="flex items-center gap-2.5 text-muted">
              <Globe className="size-4" /> Times shown in {tz.replace(/_/g, " ")}
            </li>
          </ul>
          {h.durations.length > 1 && !done && (
            <div className="mt-6">
              <p className="text-[13px] font-medium text-muted">Length</p>
              <div className="mt-1.5 flex gap-1.5">
                {h.durations.map((d) => (
                  <button
                    key={d}
                    onClick={() => {
                      setDuration(d);
                      setSlot(null);
                    }}
                    className={cn("h-8 rounded-lg border px-3 text-[13px]", d === length ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-subtle")}
                  >
                    {d} min
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Picker / form / confirmation */}
        <div className="min-h-[460px] p-6">
          {done ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-lime text-[#0d0d0b]">
                <CalendarCheck className="size-7" />
              </span>
              <h2 className="mt-5 text-3xl font-bold">You're booked</h2>
              <p className="mt-2 text-muted">
                {format(new Date(done.start), "EEEE d MMMM")}, {clock(done.start)}–{clock(done.end)} with {done.with}
              </p>
              <p className="mt-1 text-sm text-subtle">{done.host} will send the video link before the call.</p>
              <a href={bookingLinks(done).google} target="_blank" rel="noreferrer" className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90">
                <CalendarPlus className="size-4" /> Add to Google Calendar
              </a>
            </div>
          ) : slot ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                book.mutate();
              }}
              className="mx-auto max-w-md space-y-4"
            >
              <button type="button" onClick={() => setSlot(null)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
                <ArrowLeft className="size-4" /> Pick another time
              </button>
              <div className="rounded-xl bg-lime px-4 py-3 text-[#0d0d0b]">
                <p className="font-display text-lg font-bold">
                  {format(new Date(slot), "EEEE d MMMM")}, {clock(slot)}
                </p>
                <p className="text-sm">{minutesLabel(length)} with {h.name}</p>
              </div>
              <Input label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required data-autofocus autoComplete="name" />
              <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" />
              <Input label="Role you're applying for" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Optional" />
              <Textarea label="Anything we should know?" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
              {book.isError && <p className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">{errorMessage(book.error)}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" loading={book.isPending}>
                Confirm booking
              </Button>
            </form>
          ) : (
            <div className="grid gap-8 md:grid-cols-[1fr_200px]">
              <div>
                <h2 className="text-lg font-semibold">Pick a day</h2>
                {days.isLoading ? (
                  <div className="mt-6 flex justify-center">
                    <Spinner />
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i} className="pb-1 text-xs font-medium text-subtle">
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
                          aria-label={`${format(d, "EEEE d MMMM")}, ${n} times free`}
                          className={cn(
                            "relative aspect-square rounded-lg text-sm transition-colors tnum",
                            active ? "bg-fg font-semibold text-bg" : n ? "bg-surface-2 font-medium hover:bg-lime hover:text-[#0d0d0b]" : "text-subtle/60"
                          )}
                        >
                          {format(d, "d")}
                          {n > 0 && !active && <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-fg/60" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                {days.data && !firstOpen && <p className="mt-4 text-sm text-muted">No free times in the next three weeks. Please check back later.</p>}
              </div>
              <div>
                <h2 className="text-lg font-semibold">{selectedDay ? format(selectedDay, "EEE d MMM") : "Times"}</h2>
                <div className="mt-4 max-h-80 space-y-1.5 overflow-y-auto pr-1">
                  {slots.isLoading && <Spinner className="mx-auto block" />}
                  {slots.data?.slots.map((s) => (
                    <button key={s} onClick={() => setSlot(s)} className="flex h-10 w-full items-center justify-center rounded-lg border border-line font-mono text-sm hover:border-fg hover:bg-lime hover:text-[#0d0d0b]">
                      {clock(s)}
                    </button>
                  ))}
                  {slots.data && slots.data.slots.length === 0 && <p className="text-sm text-muted">Fully booked.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <Link to="/" className="mx-auto mt-6 flex w-fit items-center gap-2 text-xs text-subtle hover:text-fg">
        Scheduling by <Logo className="text-[13px]" mark={false} />
      </Link>
    </div>
  );
}
