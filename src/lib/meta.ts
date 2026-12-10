import type { Decision, InterviewType, Mode, PersonColor, Status } from "./types";

export const TYPES: { id: InterviewType; label: string; short: string }[] = [
  { id: "screen", label: "Phone screen", short: "Screen" },
  { id: "technical", label: "Technical", short: "Tech" },
  { id: "system", label: "System design", short: "Design" },
  { id: "culture", label: "Culture fit", short: "Culture" },
  { id: "final", label: "Final round", short: "Final" },
];
export const typeLabel = (t: InterviewType) => TYPES.find((x) => x.id === t)?.label ?? t;

/** CSS custom properties for an interview type's fill, edge and text */
export const typeStyle = (t: InterviewType) =>
  ({ "--fill": `var(--t-${t})`, "--edge": `var(--t-${t}-edge)`, color: "var(--t-text)" }) as React.CSSProperties;

export const MODES: { id: Mode; label: string }[] = [
  { id: "video", label: "Video call" },
  { id: "phone", label: "Phone" },
  { id: "onsite", label: "On-site" },
];
export const modeLabel = (m: Mode) => MODES.find((x) => x.id === m)?.label ?? m;

export const STATUSES: { id: Status; label: string }[] = [
  { id: "scheduled", label: "Scheduled" },
  { id: "completed", label: "Completed" },
  { id: "no_show", label: "No-show" },
  { id: "cancelled", label: "Cancelled" },
];
export const statusLabel = (s: Status) => STATUSES.find((x) => x.id === s)?.label ?? s;

// Ordered from strongest "no" to strongest "yes" so the scale reads left to right
export const DECISIONS: { id: Decision; label: string; color: string }[] = [
  { id: "strong_no_hire", label: "Strong no", color: "var(--d-strong-no)" },
  { id: "no_hire", label: "No hire", color: "var(--d-no)" },
  { id: "hire", label: "Hire", color: "var(--d-yes)" },
  { id: "strong_hire", label: "Strong hire", color: "var(--d-strong-yes)" },
];
export const decisionMeta = (d: Decision) => DECISIONS.find((x) => x.id === d)!;

export const PERSON_COLORS: Record<PersonColor, string> = {
  ink: "bg-fg text-bg",
  lime: "bg-[#d6ff3d] text-[#0d0d0b]",
  sky: "bg-[#9cc8ff] text-[#0d0d0b]",
  coral: "bg-[#ffb199] text-[#0d0d0b]",
  teal: "bg-[#8fe0d0] text-[#0d0d0b]",
  rose: "bg-[#ffadc9] text-[#0d0d0b]",
};

export const DURATIONS = [15, 30, 45, 60, 75, 90, 120];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
