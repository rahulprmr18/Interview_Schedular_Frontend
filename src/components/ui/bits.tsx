import type { ReactNode } from "react";
import { Check, CircleSlash, UserX } from "lucide-react";
import type { Interview, InterviewType, Interviewer, Status } from "@/lib/types";
import { PERSON_COLORS, statusLabel, typeLabel, typeStyle } from "@/lib/meta";
import { cn, initials } from "@/lib/utils";

export function Logo({ className, mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-[19px] font-bold tracking-[-0.04em]", className)}>
      {mark && (
        <svg viewBox="0 0 64 64" className="size-7 shrink-0" aria-hidden>
          <rect width="64" height="64" rx="14" className="fill-fg" />
          <rect x="14" y="16" width="36" height="34" rx="5" fill="none" strokeWidth="4" className="stroke-bg" />
          <path d="M14 27h36" strokeWidth="4" className="stroke-bg" />
          <rect x="21" y="33" width="12" height="10" rx="2" fill="#d6ff3d" />
        </svg>
      )}
      panelday
    </span>
  );
}

export function Avatar({ person, className }: { person: Pick<Interviewer, "name" | "color">; className?: string }) {
  return (
    <span
      title={person.name}
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ring-surface select-none", PERSON_COLORS[person.color] ?? PERSON_COLORS.ink, className)}
    >
      {initials(person.name)}
    </span>
  );
}

export function AvatarStack({ people, max = 3, className }: { people: Interviewer[]; max?: number; className?: string }) {
  const shown = people.slice(0, max);
  return (
    <span className={cn("flex -space-x-1.5", className)}>
      {shown.map((p) => (
        <Avatar key={p._id} person={p} className="size-6 text-[10px]" />
      ))}
      {people.length > max && (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-surface-2 text-[10px] font-medium text-muted ring-2 ring-surface">+{people.length - max}</span>
      )}
    </span>
  );
}

export function TypeTag({ type, className }: { type: InterviewType; className?: string }) {
  return (
    <span style={typeStyle(type)} className={cn("inline-flex items-center gap-1.5 rounded-md bg-[var(--fill)] px-2 py-0.5 text-xs font-medium", className)}>
      <span className="size-1.5 rounded-full bg-[var(--edge)]" aria-hidden />
      {typeLabel(type)}
    </span>
  );
}

const statusStyles: Record<Status, string> = {
  scheduled: "bg-surface-2 text-muted",
  completed: "bg-ok-soft text-ok",
  no_show: "bg-danger-soft text-danger",
  cancelled: "bg-surface-2 text-subtle line-through",
};
const statusIcons: Partial<Record<Status, ReactNode>> = {
  completed: <Check className="size-3" />,
  no_show: <UserX className="size-3" />,
  cancelled: <CircleSlash className="size-3" />,
};

export function StatusTag({ interview }: { interview: Pick<Interview, "status" | "end" | "feedback"> }) {
  const needsFeedback = interview.status !== "cancelled" && interview.status !== "no_show" && new Date(interview.end) < new Date() && !interview.feedback;
  if (needsFeedback)
    return <span className="inline-flex items-center gap-1 rounded-md bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">Feedback due</span>;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", statusStyles[interview.status])}>
      {statusIcons[interview.status]}
      {statusLabel(interview.status)}
    </span>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface px-1 font-mono text-[11px] text-muted shadow-[inset_0_-1px_0_var(--line)]", className)}>
      {children}
    </kbd>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-surface-2", className)} aria-hidden />;
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="graph flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-lime text-[#0d0d0b] [&_svg]:size-5">{icon}</div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span role="status" aria-label="Loading" className={cn("inline-block size-5 animate-spin rounded-full border-2 border-line border-t-fg", className)} />;
}
