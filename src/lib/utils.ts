import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { addMinutes, differenceInMinutes, format, isSameDay, isToday, isTomorrow, isYesterday, startOfDay } from "date-fns";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export const firstName = (name = "") => name.split(/\s+/)[0] ?? name;

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** 09:30 */
export const clock = (d: Date | string) => format(new Date(d), "HH:mm");

/** 09:30–10:15 */
export const timeRange = (start: Date | string, end: Date | string) => `${clock(start)}–${clock(end)}`;

/** Today, Tomorrow, Yesterday or Mon 14 Dec */
export const dayLabel = (d: Date | string) => {
  const date = new Date(d);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEE d MMM");
};

export const minutesLabel = (m: number) => {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

export const durationOf = (start: Date | string, end: Date | string) => differenceInMinutes(new Date(end), new Date(start));

/** "in 2 h", "in 3 days", "4 days ago" */
export const relative = (d: Date | string) => {
  const diff = new Date(d).getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const mins = Math.round(diff / 60_000);
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
};

export const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const bookingUrl = (slug: string) => `${window.location.origin}/book/${slug}`;

/** yyyy-MM-dd for <input type="date"> */
export const dateInput = (d: Date) => format(d, "yyyy-MM-dd");

/** Combine a yyyy-MM-dd date and HH:mm time into a local Date */
export const combine = (date: string, time: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min);
};

export const roundUpTo = (d: Date, step = 15) => {
  const minutes = d.getHours() * 60 + d.getMinutes();
  const next = Math.ceil((minutes + 1) / step) * step;
  return addMinutes(startOfDay(d), next);
};

export { isSameDay };
