import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { addDays, addMinutes, startOfWeek } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { useAuth } from "@/context/auth";
import { errorMessage } from "@/lib/api";
import type { Interview, InterviewType, Interviewer } from "@/lib/types";
import { DECISIONS } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Kbd, Logo } from "@/components/ui/bits";
import { WeekCalendar } from "@/components/calendar/WeekCalendar";

const PANEL: Interviewer[] = [
  { _id: "m", name: "Maya Iyer", email: "", title: "Engineering Manager", color: "lime" },
  { _id: "a", name: "Arjun Mehta", email: "", title: "Staff Engineer", color: "sky" },
  { _id: "s", name: "Sara Thomas", email: "", title: "Designer", color: "coral" },
  { _id: "k", name: "Kabir Shah", email: "", title: "Talent", color: "teal" },
];

// [day, "HH:mm", minutes, type, candidate, panel]
const SAMPLE: [number, string, number, InterviewType, string, string[]][] = [
  [0, "10:00", 60, "technical", "Ananya Rao", ["a"]],
  [0, "14:00", 30, "screen", "Dev Bhatia", ["k"]],
  [1, "09:30", 60, "system", "Leah Fernandes", ["m", "a"]],
  [1, "11:00", 45, "culture", "Rohan Kapoor", ["s"]],
  [1, "11:15", 45, "screen", "Isha Malhotra", ["k"]],
  [2, "13:00", 60, "final", "Vikram Nair", ["m", "k"]],
  [3, "10:00", 45, "technical", "Priya Menon", ["a"]],
  [3, "14:30", 60, "system", "Omar Siddiqui", ["m"]],
  [4, "11:30", 30, "screen", "Tara Bose", ["k"]],
  [4, "15:00", 60, "culture", "Meera Pillai", ["s", "m"]],
];

function useSampleWeek() {
  return useMemo(() => {
    const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
    const days = Array.from({ length: 5 }, (_, i) => addDays(monday, i));
    const interviews: Interview[] = SAMPLE.map(([d, time, mins, type, name, panel], idx) => {
      const [h, m] = time.split(":").map(Number);
      const start = addMinutes(days[d], h * 60 + m);
      return {
        _id: `sample-${idx}`,
        candidate: { name, email: "" },
        role: "",
        type,
        mode: "video",
        location: "",
        interviewers: PANEL.filter((p) => panel.includes(p._id)),
        start: start.toISOString(),
        end: addMinutes(start, mins).toISOString(),
        status: addMinutes(start, mins) < new Date() ? "completed" : "scheduled",
        notes: "",
        source: "manual",
        createdAt: "",
        feedback: { rating: 4, decision: "hire", notes: "", submittedAt: "" },
      };
    });
    return { days, interviews };
  }, []);
}

function DemoButton({ size = "lg", children, className }: { size?: "md" | "lg"; children: React.ReactNode; className?: string }) {
  const { startDemo, user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="primary"
      size={size}
      loading={busy}
      className={className}
      onClick={async () => {
        if (user) return navigate("/app");
        setBusy(true);
        try {
          await startDemo();
          navigate("/app");
        } catch (e) {
          toast.error(errorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </Button>
  );
}

function Feature({ kicker, title, children, visual, flip }: { kicker: string; title: React.ReactNode; children: React.ReactNode; visual: React.ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-10 border-t border-line py-16 lg:grid-cols-2 lg:gap-16">
      <div className={cn(flip && "lg:order-2")}>
        <p className="font-mono text-xs text-muted">{kicker}</p>
        <h3 className="mt-3 text-3xl leading-[1.05] font-bold sm:text-4xl">{title}</h3>
        <p className="mt-4 max-w-md leading-relaxed text-muted">{children}</p>
      </div>
      <div className={cn("graph rounded-2xl border border-line p-6 sm:p-10", flip && "lg:order-1")}>{visual}</div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const { days, interviews } = useSampleWeek();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
        <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <Link to="/" aria-label="Panelday home">
            <Logo />
          </Link>
          <a href="#features" className="hidden text-sm text-muted hover:text-fg sm:block">
            Features
          </a>
          <a href="#booking" className="hidden text-sm text-muted hover:text-fg sm:block">
            Booking links
          </a>
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <ButtonLink to="/app" variant="ink" size="sm">
                Open Panelday
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/login" variant="ghost" size="sm">
                  Log in
                </ButtonLink>
                <DemoButton size="md">Try the demo</DemoButton>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="graph border-b border-line">
        <div className="mx-auto max-w-6xl px-5 pt-16 pb-20 sm:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-[#5b7d00] dark:bg-lime" /> Interview scheduling for small hiring teams
          </p>
          <h1 className="mt-6 max-w-4xl text-[2.9rem] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance sm:text-7xl lg:text-[5.4rem]">
            Stop playing <span className="mark">calendar Tetris</span> with your interview panel.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Panelday finds a time that works for every interviewer, blocks double-bookings before they happen, and gives candidates a link to book themselves.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <DemoButton>
              Open the live demo <ArrowRight />
            </DemoButton>
            <ButtonLink to="/register" size="lg">
              Create a workspace
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-subtle">No sign-up for the demo. You get a private, pre-filled workspace for 24 hours.</p>

          {/* The real calendar, read-only, with a sample week */}
          <div className="relative mt-16">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_40px_100px_-50px_rgb(13_13_11/0.5)]">
              <div className="flex h-10 items-center gap-1.5 border-b border-line px-4">
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="ml-3 font-mono text-xs text-subtle">panelday / calendar / this week</span>
              </div>
              <WeekCalendar days={days} interviews={interviews} readOnly hourHeight={46} scrollToHour={8.5} className="h-[440px]" availability={{ days: [1, 2, 3, 4, 5], start: "09:00", end: "18:00" }} />
            </div>
            <div className="absolute -bottom-6 left-4 hidden max-w-xs animate-in items-start gap-2.5 rounded-xl border border-line bg-surface p-3 text-sm shadow-xl sm:flex">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
              <p>
                <span className="font-medium">Arjun is already booked</span>
                <span className="block text-muted">Technical with Priya Menon, Thu 10:00</span>
              </p>
            </div>
            <div className="absolute -top-6 right-4 hidden animate-in rounded-xl border border-line bg-surface p-3 shadow-xl md:block">
              <p className="flex items-center gap-1.5 text-xs font-medium">
                <Sparkles className="size-3.5" /> Free for Maya + Arjun
              </p>
              <div className="mt-2 flex gap-1.5">
                {["Wed 10:30", "Wed 15:00", "Fri 09:30"].map((t, i) => (
                  <span key={t} className={cn("rounded-md border px-2 py-1 font-mono text-xs", i === 0 ? "border-fg bg-lime text-[#0d0d0b]" : "border-line")}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 pt-10">
        <Feature
          kicker="Conflict checks"
          title={
            <>
              Double-booked? <span className="mark">Not on our watch.</span>
            </>
          }
          visual={
            <div className="space-y-3">
              <div className="rounded-lg border-l-[3px] border-[var(--t-technical-edge)] bg-[var(--t-technical)] p-3 text-[var(--t-text)]">
                <p className="text-sm font-semibold">Priya Menon</p>
                <p className="font-mono text-xs opacity-70">Thu 10:00–10:45 · Technical · Arjun</p>
              </div>
              <div className="ml-8 rounded-lg border-2 border-dashed border-danger/60 bg-surface p-3 opacity-90">
                <p className="text-sm font-semibold">New interview</p>
                <p className="font-mono text-xs text-muted">Thu 10:30–11:30 · Arjun</p>
              </div>
              <div className="flex gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-sm text-warn">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>Arjun Mehta is already booked: Technical with Priya Menon, Thu 10:00</span>
              </div>
            </div>
          }
        >
          Every interviewer and every candidate is checked for overlaps, both as you type and again on the server. Two panels can run side by side; one person can't be in two rooms.
        </Feature>

        <Feature
          flip
          kicker="Slot finder"
          title="Find a time the whole panel can make."
          visual={
            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap gap-1.5">
                {PANEL.slice(0, 3).map((p, i) => (
                  <span key={p._id} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-[13px]", i < 2 ? "border-fg bg-fg text-bg" : "border-line text-muted")}>
                    <Avatar person={p} className="size-6 text-[10px] ring-0" /> {p.name}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">Free 60 min slots where Maya and Arjun are both available:</p>
              {[
                ["Tomorrow", ["10:30", "11:00", "15:00"]],
                ["Friday", ["09:30", "14:00", "16:30"]],
              ].map(([d, times]) => (
                <div key={d as string} className="mt-2.5">
                  <p className="text-xs font-medium">{d}</p>
                  <div className="mt-1 flex gap-1">
                    {(times as string[]).map((t, i) => (
                      <span key={t} className={cn("rounded-md border px-2 py-1 font-mono text-xs", d === "Tomorrow" && i === 0 ? "border-fg bg-lime text-[#0d0d0b]" : "border-line")}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          }
        >
          Pick the people and the length. Panelday reads everyone's calendar, respects working hours and buffers between interviews, and hands you times that actually work.
        </Feature>

        <div id="booking" />
        <Feature
          kicker="Booking links"
          title={
            <>
              Send one link. <span className="mark">Skip twelve emails.</span>
            </>
          }
          visual={
            <div className="mx-auto max-w-sm rounded-xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">Kabir Shah</p>
              <p className="font-display text-lg font-bold">Book an interview</p>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
                {Array.from({ length: 14 }, (_, i) => {
                  const open = ![5, 6, 12, 13, 2].includes(i);
                  return (
                    <span key={i} className={cn("flex aspect-square items-center justify-center rounded-md tnum", i === 8 ? "bg-fg text-bg" : open ? "bg-surface-2" : "text-subtle/50")}>
                      {i + 7}
                    </span>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {["09:30", "10:00", "11:45", "14:00", "15:15", "16:30"].map((t, i) => (
                  <span key={t} className={cn("rounded-md border py-1.5 text-center font-mono text-xs", i === 2 ? "border-fg bg-lime text-[#0d0d0b]" : "border-line")}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          }
        >
          Candidates pick from times you're genuinely free, shown in their own timezone. The slot is re-checked when they confirm, so two people can never grab the same one.
        </Feature>

        <Feature
          flip
          kicker="Scorecards"
          title="Capture the verdict while it's fresh."
          visual={
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="font-display font-bold">How did it go?</p>
              <div className="mt-3 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={cn("flex size-9 items-center justify-center rounded-lg border font-mono text-sm", n <= 4 ? "border-fg bg-fg text-bg" : "border-line text-muted")}>
                    {n}
                  </span>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {DECISIONS.map((d) => (
                  <span key={d.id} className={cn("flex h-14 flex-col items-center justify-center gap-1 rounded-lg border text-xs", d.id === "hire" ? "border-fg font-semibold" : "border-line text-muted")}>
                    <span className="size-2.5 rounded-full" style={{ background: d.color }} />
                    {d.label}
                  </span>
                ))}
              </div>
            </div>
          }
        >
          Rate the interview, make a call from strong no to strong hire, and leave notes for the next round. Insights rolls it all up with show rates and panel load.
        </Feature>
      </section>

      {/* Keyboard band */}
      <section className="mt-10 bg-fg text-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl leading-tight font-bold sm:text-5xl">Built for people who live in their calendar.</h2>
            <p className="mt-4 max-w-md text-bg/70">Drag to create, drag to move, drag an edge to resize. Everything else is a keystroke away.</p>
          </div>
          <div className="flex flex-wrap gap-3 [&_kbd]:h-14 [&_kbd]:min-w-14 [&_kbd]:rounded-xl [&_kbd]:border-bg/25 [&_kbd]:bg-transparent [&_kbd]:px-4 [&_kbd]:font-display [&_kbd]:text-xl [&_kbd]:text-bg [&_kbd]:shadow-[inset_0_-3px_0_rgb(255_255_255/0.15)]">
            {[
              ["N", "new"],
              ["T", "today"],
              ["←", "back"],
              ["→", "next"],
              ["⌘K", "search"],
              ["?", "help"],
            ].map(([k, what]) => (
              <span key={k} className="flex flex-col items-center gap-1.5">
                <Kbd>{k}</Kbd>
                <span className="font-mono text-xs text-bg/60">{what}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Colophon */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="text-3xl font-bold">Under the hood</h2>
          <p className="mt-3 max-w-sm text-muted">A full-stack project by Rahul Parmar. The calendar, drag-and-drop and slot maths are written from scratch.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href="https://github.com/rahulprmr18/Interview_Schedular_Frontend" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:border-subtle">
              Frontend code <ArrowUpRight className="size-4" />
            </a>
            <a href="https://github.com/rahulprmr18/Interview_Schedular_Backend" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:border-subtle">
              Backend code <ArrowUpRight className="size-4" />
            </a>
          </div>
        </div>
        <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {[
            ["Frontend", "React 19, TypeScript, Vite, Tailwind CSS, TanStack Query with optimistic updates, date-fns."],
            ["Calendar", "Custom week grid with pointer-event drag, 15-minute snapping, overlap layout and a live now line."],
            ["Backend", "Express 5, MongoDB with Mongoose, Zod validation, JWT sessions via jose, rate limiting."],
            ["Scheduling", "Timezone-aware slot maths, per-interviewer conflict detection, self-expiring demo sandboxes."],
          ].map(([k, v]) => (
            <div key={k} className="border-t border-line pt-4">
              <dt className="font-mono text-xs text-muted">{k}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="graph border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-24 text-center">
          <h2 className="mx-auto max-w-3xl text-4xl leading-[1.02] font-extrabold tracking-[-0.04em] sm:text-6xl">
            Your next interview loop, <span className="mark">sorted by Friday.</span>
          </h2>
          <div className="mt-8 flex justify-center">
            <DemoButton>
              Open the live demo <ArrowRight />
            </DemoButton>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <Logo className="text-base" />
          <p>© {new Date().getFullYear()} Panelday · Built by Rahul Parmar</p>
        </div>
      </footer>
    </div>
  );
}
