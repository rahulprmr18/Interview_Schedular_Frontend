import type { Decision, Interview, InterviewType, Mode, PersonColor, Status } from "./types";

/** Interview types are drawn as transit lines, each with a short line code */
export const TYPES: { id: InterviewType; label: string; code: string }[] = [
  { id: "screen", label: "Phone screen", code: "PH" },
  { id: "technical", label: "Technical", code: "TE" },
  { id: "system", label: "System design", code: "SD" },
  { id: "culture", label: "Culture fit", code: "CU" },
  { id: "final", label: "Final round", code: "FN" },
];
export const typeLabel = (t: InterviewType) => TYPES.find((x) => x.id === t)?.label ?? t;
export const typeCode = (t: InterviewType) => TYPES.find((x) => x.id === t)?.code ?? "??";

/** Sets --l (line colour) and --on-l (text on a solid line colour) for an interview type */
export const typeStyle = (t: InterviewType) =>
  ({ "--l": `var(--line-${t})`, "--on-l": t === "culture" ? "#111111" : "#ffffff" }) as React.CSSProperties;

export const MODES: { id: Mode; label: string; board: string }[] = [
  { id: "video", label: "Video call", board: "VIDEO" },
  { id: "phone", label: "Phone", board: "PHONE" },
  { id: "onsite", label: "On-site", board: "ONSITE" },
];
export const modeLabel = (m: Mode) => MODES.find((x) => x.id === m)?.label ?? m;
export const modeBoard = (m: Mode) => MODES.find((x) => x.id === m)?.board ?? m;

export const STATUSES: { id: Status; label: string }[] = [
  { id: "scheduled", label: "Scheduled" },
  { id: "completed", label: "Completed" },
  { id: "no_show", label: "No-show" },
  { id: "cancelled", label: "Cancelled" },
];
export const statusLabel = (s: Status) => STATUSES.find((x) => x.id === s)?.label ?? s;

export type ServiceTone = "ontime" | "boarding" | "live" | "departed" | "cancelled";

/** How an interview reads on a departure board right now */
export function serviceStatus(i: Pick<Interview, "status" | "start" | "end">, now = new Date()): { label: string; tone: ServiceTone } {
  const start = new Date(i.start).getTime();
  const end = new Date(i.end).getTime();
  const t = now.getTime();
  if (i.status === "cancelled") return { label: "Cancelled", tone: "cancelled" };
  if (i.status === "no_show") return { label: "Missed", tone: "cancelled" };
  if (i.status === "completed" || t >= end) return { label: "Departed", tone: "departed" };
  if (t >= start) return { label: "In session", tone: "live" };
  if (start - t <= 10 * 60_000) return { label: "Boarding", tone: "boarding" };
  return { label: "On time", tone: "ontime" };
}

// Ordered from strongest "no" to strongest "yes" so the scale reads left to right
export const DECISIONS: { id: Decision; label: string; color: string }[] = [
  { id: "strong_no_hire", label: "Strong no", color: "var(--d-strong-no)" },
  { id: "no_hire", label: "No hire", color: "var(--d-no)" },
  { id: "hire", label: "Hire", color: "var(--d-yes)" },
  { id: "strong_hire", label: "Strong hire", color: "var(--d-strong-yes)" },
];
export const decisionMeta = (d: Decision) => DECISIONS.find((x) => x.id === d)!;

// Interviewer badge colours (stored names kept for compatibility, shown in the station palette)
export const PERSON_COLORS: Record<PersonColor, string> = {
  ink: "bg-fg text-bg",
  lime: "bg-[#ffd21f] text-[#111]",
  sky: "bg-[#0068c9] text-white",
  coral: "bg-[#ff8a5c] text-[#111]",
  teal: "bg-[#00924a] text-white",
  rose: "bg-[#cf0069] text-white",
};

export const DURATIONS = [15, 30, 45, 60, 75, 90, 120];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
