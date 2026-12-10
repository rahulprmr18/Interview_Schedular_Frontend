import type { Interview } from "./types";
import { modeLabel, typeLabel } from "./meta";

/** 20261214T093000Z */
const stamp = (d: Date | string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const escapeIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

const describe = (i: Interview) =>
  [
    `${typeLabel(i.type)} interview${i.role ? ` for ${i.role}` : ""}`,
    `Candidate: ${i.candidate.name}${i.candidate.email ? ` <${i.candidate.email}>` : ""}`,
    i.interviewers.length ? `Panel: ${i.interviewers.map((p) => p.name).join(", ")}` : "",
    `Format: ${modeLabel(i.mode)}`,
    i.notes ? `\n${i.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

const title = (i: Interview) => `${typeLabel(i.type)}: ${i.candidate.name}${i.role ? ` (${i.role})` : ""}`;

export function downloadIcs(i: Interview) {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Panelday//Interview//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${i._id}@panelday`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(i.start)}`,
    `DTEND:${stamp(i.end)}`,
    `SUMMARY:${escapeIcs(title(i))}`,
    `DESCRIPTION:${escapeIcs(describe(i))}`,
    i.location ? `LOCATION:${escapeIcs(i.location)}` : "",
    i.status === "cancelled" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${i.candidate.name.replace(/\s+/g, "-").toLowerCase()}-interview.ics` });
  a.click();
  URL.revokeObjectURL(url);
}

export const googleCalendarUrl = (i: Interview) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: title(i),
    dates: `${stamp(i.start)}/${stamp(i.end)}`,
    details: describe(i),
    location: i.location,
  })}`;

export const inviteText = (i: Interview) =>
  `${title(i)}\n${new Date(i.start).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short" })} (${Intl.DateTimeFormat().resolvedOptions().timeZone})\n\n${describe(i)}${i.location ? `\nWhere: ${i.location}` : ""}`;

/** Same links for a public booking confirmation */
export const bookingLinks = (b: { start: string; end: string; host: string }) => ({
  google: `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: `Interview with ${b.host}`,
    dates: `${stamp(b.start)}/${stamp(b.end)}`,
  })}`,
});
