import type { ReactNode } from "react";
import type { Interview, InterviewType, Interviewer } from "@/lib/types";
import { PERSON_COLORS, serviceStatus, typeCode, typeLabel, typeStyle, type ServiceTone } from "@/lib/meta";
import { cn, initials } from "@/lib/utils";
import { useNow } from "@/hooks/misc";

/** Station-sign wordmark: a black plate with condensed white lettering and a red marker */
export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-[3px] px-2", inverted ? "bg-white text-[#111]" : "bg-[#111] text-white dark:bg-white dark:text-[#111]")}>
        <span className="size-2 bg-signal" aria-hidden />
        <span className="sign text-[19px] leading-none">Panelday</span>
      </span>
    </span>
  );
}

/** Transit-style line badge with the interview type's code */
export function LineBadge({ type, className }: { type: InterviewType; className?: string }) {
  return (
    <span
      style={typeStyle(type)}
      title={typeLabel(type)}
      className={cn("sign inline-flex h-5 min-w-7 items-center justify-center rounded-[3px] bg-[var(--l)] px-1 text-[13px] leading-none text-[var(--on-l)]", className)}
    >
      {typeCode(type)}
    </span>
  );
}

export function TypeTag({ type, className }: { type: InterviewType; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", className)}>
      <LineBadge type={type} />
      {typeLabel(type)}
    </span>
  );
}

export function Avatar({ person, className }: { person: Pick<Interviewer, "name" | "color">; className?: string }) {
  return (
    <span
      title={person.name}
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-[4px] text-[11px] font-bold ring-2 ring-surface select-none", PERSON_COLORS[person.color] ?? PERSON_COLORS.ink, className)}
    >
      {initials(person.name)}
    </span>
  );
}

export function AvatarStack({ people, max = 3, className }: { people: Interviewer[]; max?: number; className?: string }) {
  const shown = people.slice(0, max);
  return (
    <span className={cn("flex -space-x-1", className)}>
      {shown.map((p) => (
        <Avatar key={p._id} person={p} className="size-6 text-[10px]" />
      ))}
      {people.length > max && (
        <span className="inline-flex size-6 items-center justify-center rounded-[4px] bg-surface-2 text-[10px] font-semibold text-muted ring-2 ring-surface">+{people.length - max}</span>
      )}
    </span>
  );
}

const toneStyles: Record<ServiceTone, string> = {
  ontime: "bg-surface-2 text-fg",
  boarding: "bg-warn-soft text-warn",
  live: "bg-ok-soft text-ok",
  departed: "bg-surface-2 text-subtle",
  cancelled: "bg-danger-soft text-danger",
};

/** Departure-board status (On time, Boarding, In session, Departed, Cancelled, Missed) plus "Feedback due" */
export function StatusTag({ interview }: { interview: Pick<Interview, "status" | "start" | "end" | "feedback"> }) {
  const now = useNow(30_000);
  const needsFeedback = interview.status !== "cancelled" && interview.status !== "no_show" && new Date(interview.end) < now && !interview.feedback;
  const s = serviceStatus(interview, now);
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("sign-label rounded-[3px] px-1.5 py-0.5", toneStyles[s.tone])}>{s.label}</span>
      {needsFeedback && <span className="sign-label rounded-[3px] bg-warn-soft px-1.5 py-0.5 text-warn">Feedback due</span>}
    </span>
  );
}

/** Analog station clock: plain face, bold ticks, a thin red sweep hand */
export function StationClock({ size = 28, className, light }: { size?: number; className?: string; light?: boolean }) {
  const now = useNow(1000);
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const ink = light ? "#ffffff" : "currentColor";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={`Time ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}>
      <circle cx="50" cy="50" r="47" fill="none" stroke={ink} strokeWidth="4" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="48" y="8" width="4" height={i % 3 === 0 ? 13 : 8} fill={ink} transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <rect x="47" y="24" width="6" height="30" rx="1" fill={ink} transform={`rotate(${h * 30} 50 50)`} />
      <rect x="48" y="14" width="4" height="40" rx="1" fill={ink} transform={`rotate(${m * 6} 50 50)`} />
      <g transform={`rotate(${s * 6} 50 50)`}>
        <rect x="49.2" y="12" width="1.6" height="48" fill="var(--signal)" />
      </g>
      <circle cx="50" cy="50" r="3" fill="var(--signal)" />
    </svg>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] border border-line bg-surface px-1 text-[11px] font-semibold whitespace-nowrap text-muted", className)}>
      {children}
    </kbd>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[4px] bg-surface-2", className)} aria-hidden />;
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-md border-2 border-dashed border-line px-6 py-14 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-[4px] bg-fg text-bg [&_svg]:size-5">{icon}</div>
      <p className="sign text-3xl">{title}</p>
      {children && <p className="mt-2 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span role="status" aria-label="Loading" className={cn("inline-block size-5 animate-spin rounded-full border-2 border-line border-t-signal", className)} />;
}
