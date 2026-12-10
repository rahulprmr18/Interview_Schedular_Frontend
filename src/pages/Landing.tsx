import { useMemo } from "react";
import { Link } from "react-router-dom";
import { addMinutes, format } from "date-fns";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/context/auth";
import type { Interview, InterviewType, Interviewer } from "@/lib/types";
import { TYPES } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { useNow } from "@/hooks/misc";
import { ButtonLink } from "@/components/ui/button";
import { Logo, StationClock } from "@/components/ui/bits";
import { DepartureBoard } from "@/components/board/DepartureBoard";
import { Ticket } from "@/components/board/Ticket";

const PANEL: Record<string, Interviewer> = {
  m: { _id: "m", name: "Maya Iyer", email: "", title: "", color: "lime" },
  a: { _id: "a", name: "Arjun Mehta", email: "", title: "", color: "sky" },
  s: { _id: "s", name: "Sara Thomas", email: "", title: "", color: "coral" },
  k: { _id: "k", name: "Kabir Shah", email: "", title: "", color: "teal" },
};

// Sample board, timed around "now" so the remarks (boarding, in session...) are live
// [minutes from now, length, type, candidate, panel, mode, status]
const SAMPLE: [number, number, InterviewType, string, string[], Interview["mode"], Interview["status"]][] = [
  [-95, 60, "technical", "Ananya Rao", ["a"], "video", "completed"],
  [-6, 30, "screen", "Priya Menon", ["k"], "phone", "scheduled"],
  [7, 45, "culture", "Rohan Kapoor", ["s", "k"], "video", "scheduled"],
  [70, 60, "system", "Omar Siddiqui", ["m"], "video", "scheduled"],
  [145, 60, "final", "Leah Fernandes", ["m", "k"], "onsite", "scheduled"],
  [210, 30, "screen", "Dev Bhatia", ["k"], "phone", "cancelled"],
];

function useSampleBoard() {
  return useMemo(() => {
    const base = new Date();
    base.setSeconds(0, 0);
    return SAMPLE.map(([offset, mins, type, name, panel, mode, status], idx) => {
      const start = addMinutes(base, offset - (base.getMinutes() % 5));
      return {
        _id: `s${idx}`,
        candidate: { name, email: "" },
        role: "",
        type,
        mode,
        location: "",
        interviewers: panel.map((p) => PANEL[p]),
        start: start.toISOString(),
        end: addMinutes(start, mins).toISOString(),
        status,
        notes: "",
        source: "manual",
        createdAt: "",
      } satisfies Interview;
    });
  }, []);
}

/** The hiring pipeline drawn as a transit line: one stop per interview type */
function TransitMap() {
  const stops = [{ id: "start", label: "Applied", code: "" }, ...TYPES.map((t) => ({ id: t.id, label: t.label, code: t.code })), { id: "end", label: "Offer", code: "" }];
  const x = (i: number) => 60 + i * (880 / (stops.length - 1));
  const Y = 130;
  return (
    <svg viewBox="0 0 1000 250" className="w-full min-w-[720px]" role="img" aria-label="Hiring pipeline: Applied, Phone screen, Technical, System design, Culture fit, Final round, Offer">
      {/* Self-booking branch joining at the phone screen */}
      <path d={`M ${x(0) + 10} 30 H ${x(1) - 60} Q ${x(1)} 30 ${x(1)} ${Y - 20}`} fill="none" stroke="var(--line-screen)" strokeWidth="8" strokeDasharray="2 14" strokeLinecap="round" />
      <text x={x(0) + 10} y="18" className="fill-current" style={{ font: "700 13px var(--font-sign)", letterSpacing: "0.08em" }}>
        CANDIDATE BOOKING LINK
      </text>
      {stops.slice(1).map((s, i) => (
        <line key={s.id} x1={x(i)} y1={Y} x2={x(i + 1)} y2={Y} stroke={s.id === "end" ? "var(--signal)" : `var(--line-${s.id})`} strokeWidth="14" strokeLinecap="round" />
      ))}
      {stops.map((s, i) => {
        const below = i % 2 === 1; // phone screen sits below, so the booking branch reaches it from above without crossing its label
        const terminal = i === 0 || i === stops.length - 1;
        return (
          <g key={s.id}>
            <circle cx={x(i)} cy={Y} r={terminal ? 17 : 13} fill="var(--surface)" stroke="var(--fg)" strokeWidth="6" />
            {i === stops.length - 1 && <circle cx={x(i)} cy={Y} r="7" fill="var(--signal)" />}
            <text x={x(i)} y={below ? Y + 48 : Y - 34} textAnchor="middle" className="fill-current" style={{ font: "800 22px var(--font-sign)", fontStretch: "72%", textTransform: "uppercase" }}>
              {s.label}
            </text>
            {s.code && (
              <g transform={`translate(${x(i) - 16} ${below ? Y + 60 : Y - 82})`}>
                <rect width="32" height="20" rx="3" fill={`var(--line-${s.id})`} />
                <text x="16" y="15" textAnchor="middle" fill={s.id === "culture" ? "#111" : "#fff"} style={{ font: "800 14px var(--font-sign)" }}>
                  {s.code}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const SERVICES: [string, string, string][] = [
  ["Drag-and-drop timetable", "Drag on the grid to schedule. Drag a block to move it, drag its edge to resize. Snaps to 15 minutes.", "N"],
  ["Conflict checks", "Every interviewer and every candidate is checked for overlaps, as you type and again on the server.", ""],
  ["Find a time", "Pick the panel and the length; get the slots everyone can make inside working hours.", ""],
  ["Departures board", "Today's interviews on a live split-flap board. Put it on the lobby screen.", ""],
  ["Booking links", "Candidates pick from times you're free, in their own timezone. Two people can never grab the same slot.", ""],
  ["Scorecards", "Rate the interview, recommend from strong no to strong hire, leave notes for the next round.", ""],
  ["Insights", "Panel load for the week, show rate, and the hiring signal across scorecards.", ""],
  ["Command palette", "Find any candidate or jump anywhere without touching the mouse.", "Ctrl K"],
];

export default function Landing() {
  const { user } = useAuth();
  const now = useNow(1000);
  const board = useSampleBoard();
  const primary = user ? { to: "/app", label: "Open your timetable" } : { to: "/register", label: "Get your workspace" };

  return (
    <div className="min-h-dvh">
      {/* Signage bar */}
      <header className="sticky top-0 z-40 bg-[#111] text-white dark:bg-black">
        <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <Link to="/" aria-label="Panelday home">
            <Logo inverted />
          </Link>
          <a href="#map" className="hidden text-sm font-semibold text-white/70 hover:text-white sm:block">
            How it works
          </a>
          <a href="#ticket" className="hidden text-sm font-semibold text-white/70 hover:text-white sm:block">
            Booking links
          </a>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden items-center gap-2 md:flex" aria-hidden>
              <StationClock size={24} light />
              <span className="sign text-xl tabular-nums">{format(now, "HH:mm")}</span>
            </span>
            {!user && (
              <Link to="/login" className="text-sm font-semibold text-white/70 hover:text-white">
                Log in
              </Link>
            )}
            <ButtonLink to={primary.to} variant="primary" size="sm">
              {user ? "Open Panelday" : "Get started"}
            </ButtonLink>
          </div>
        </nav>
      </header>

      {/* Hero: the board is the product */}
      <section className="mx-auto max-w-6xl px-5 pt-10 sm:pt-14">
        <p className="sign-label flex items-center gap-2 text-muted">
          <span className="size-2.5 bg-signal" /> Interview scheduling for hiring teams
        </p>
        <h1 className="sign mt-4 text-[17vw] leading-[0.82] sm:text-[8.5rem] lg:text-[10rem]">
          Interviews that
          <br />
          run on <span className="text-signal">time.</span>
        </h1>
        <DepartureBoard className="mt-10" interviews={board} subtitle="Sample board · live times" nameCells={16} />
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
          <p className="max-w-xl text-lg leading-relaxed text-muted">
            Panelday schedules interviews around your whole panel. It catches double-bookings before they happen, finds times everyone can
            make, and gives candidates a link to book their own slot.
          </p>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <ButtonLink to={primary.to} variant="primary" size="lg">
              {primary.label} <ArrowRight />
            </ButtonLink>
            {!user && (
              <ButtonLink to="/login" size="lg">
                Log in
              </ButtonLink>
            )}
          </div>
        </div>
      </section>

      {/* Transit map */}
      <section id="map" className="mt-24 border-y-2 border-rule bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <h2 className="sign text-6xl sm:text-7xl">One line from applied to hired.</h2>
            <p className="max-w-lg text-muted lg:justify-self-end">
              Every interview type is a line with its own colour and code. Candidates ride it stop by stop, each stop gets a scorecard, and
              the ones who book themselves join at the phone screen.
            </p>
          </div>
          <div className="-mx-5 mt-10 overflow-x-auto px-5 text-fg">
            <TransitMap />
          </div>
        </div>
      </section>

      {/* Service notice: conflicts and the slot finder */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-24 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <div>
          <h2 className="sign text-6xl">Conflicts get caught. Then fixed.</h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted">
            Two panels can run at the same time; one person can't be in two rooms. When a clash comes up, Panelday says exactly what it
            clashes with and offers the next times everyone is free.
          </p>
        </div>
        <div className="rounded-md border-4 border-[#111] bg-notice p-6 text-[#111] sm:p-8">
          <p className="sign-label flex items-center gap-2">
            <span className="flex size-5 items-center justify-center rounded-full bg-[#111] text-xs text-notice">!</span> Service notice
          </p>
          <p className="sign mt-4 text-4xl sm:text-5xl">Arjun Mehta is already booked at 15:00.</p>
          <p className="mt-3 font-medium">Technical with Kunal Desai, Friday. Please choose another departure.</p>
          <div className="mt-6 border-t-2 border-[#111]/80 pt-4">
            <p className="sign-label">Next departures with Maya + Arjun</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["Wed 10:30", "Wed 15:00", "Fri 09:30"].map((t, i) => (
                <span key={t} className={cn("sign rounded-[3px] px-3 py-1.5 text-xl", i === 0 ? "bg-[#111] text-notice" : "border-2 border-[#111]")}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Booking links as tickets */}
      <section id="ticket" className="bg-[#111] text-white dark:bg-black">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 lg:grid-cols-2">
          <div>
            <p className="sign-label text-white/60">Booking links</p>
            <h2 className="sign mt-3 text-6xl sm:text-7xl">Candidates book their own seat.</h2>
            <p className="mt-5 max-w-md leading-relaxed text-white/70">
              Send one link. Candidates see only the times you're free, in their own timezone, and leave with a ticket for their calendar.
              The slot is re-checked when they confirm, so it can't be double-sold.
            </p>
          </div>
          <Ticket
            className="-rotate-2"
            reference="PM1030"
            rows={[
              ["Passenger", "Priya Menon"],
              ["Line", "PH · Phone screen"],
              ["Date", "Thu 11 Dec"],
              ["Departs", "10:30"],
              ["Platform", "Video call"],
              ["With", "Kabir Shah"],
            ]}
          />
        </div>
      </section>

      {/* Timetable of features */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="sign text-6xl">Service timetable</h2>
        <div className="mt-8 overflow-x-auto rounded-md border-2 border-rule">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="sign-label bg-rule text-bg">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">What it does</th>
                <th className="px-4 py-3 text-right">Key</th>
              </tr>
            </thead>
            <tbody>
              {SERVICES.map(([name, what, key], i) => (
                <tr key={name} className={cn("border-t border-line", i % 2 && "bg-surface-2")}>
                  <td className="sign px-4 py-3.5 text-2xl whitespace-nowrap">{name}</td>
                  <td className="px-4 py-3.5 text-sm text-muted">{what}</td>
                  <td className="px-4 py-3.5 text-right text-sm font-bold">{key || "·"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Station information */}
      <section className="border-t-2 border-rule">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="sign text-5xl">Station information</h2>
            <p className="mt-3 max-w-sm text-muted">A full-stack project by Rahul Parmar. The timetable, drag-and-drop, split-flap board and slot maths are written from scratch.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href="https://github.com/rahulprmr18/Interview_Schedular_Frontend" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-surface px-3 text-sm font-semibold hover:border-fg">
                Frontend code <ArrowUpRight className="size-4" />
              </a>
              <a href="https://github.com/rahulprmr18/Interview_Schedular_Backend" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-surface px-3 text-sm font-semibold hover:border-fg">
                Backend code <ArrowUpRight className="size-4" />
              </a>
            </div>
          </div>
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {[
              ["Frontend", "React 19, TypeScript, Vite, Tailwind CSS, TanStack Query with optimistic updates, date-fns."],
              ["Timetable", "Custom week grid with pointer-event drag, 15-minute snapping, overlap layout and a live now line."],
              ["Backend", "Express 5, MongoDB with Mongoose, Zod validation, JWT sessions via jose, rate limiting."],
              ["Scheduling", "Timezone-aware slot maths, per-interviewer conflict detection, booking slots re-checked on the server."],
            ].map(([k, v]) => (
              <div key={k} className="border-t-2 border-rule pt-3">
                <dt className="sign-label text-muted">{k}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-signal text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-5 py-16">
          <h2 className="sign text-[18vw] leading-[0.82] sm:text-9xl">All aboard.</h2>
          <ButtonLink to={primary.to} variant="ink" size="lg" className="bg-white text-[#111] hover:bg-white/90">
            {primary.label} <ArrowRight />
          </ButtonLink>
        </div>
      </section>

      <footer className="bg-[#111] text-white/60 dark:bg-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm">
          <Logo inverted />
          <p>© {new Date().getFullYear()} Panelday · Built by Rahul Parmar</p>
        </div>
      </footer>
    </div>
  );
}
