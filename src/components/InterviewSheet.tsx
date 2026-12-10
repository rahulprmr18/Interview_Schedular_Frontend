import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addMinutes, format } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarPlus,
  CircleSlash,
  Clock,
  Copy,
  Download,
  Mail,
  MapPin,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  UserX,
  Users,
  Video,
} from "lucide-react";
import type { Decision, Interview, InterviewType, Interviewer, Mode, Status } from "@/lib/types";
import { DECISIONS, DURATIONS, MODES, STATUSES, TYPES, decisionMeta, modeLabel, typeLabel, typeStyle } from "@/lib/meta";
import { api, errorMessage } from "@/lib/api";
import { downloadIcs, googleCalendarUrl, inviteText } from "@/lib/calendar-links";
import { clock, cn, combine, dateInput, dayLabel, durationOf, minutesLabel, relative } from "@/lib/utils";
import { useDeleteInterview, useFeedback, useSaveInterview } from "@/hooks/data";
import { Button } from "./ui/button";
import { Input, Segmented, Select, Textarea } from "./ui/field";
import { Dialog, Sheet } from "./ui/overlay";
import { Avatar, StatusTag, TypeTag } from "./ui/bits";

export type SheetState = { kind: "create"; start: Date; end: Date } | { kind: "view"; interview: Interview } | null;

interface Props {
  state: SheetState;
  onClose: () => void;
  team: Interviewer[];
  /** Interviews already loaded on screen, used for the instant conflict warning */
  known: Interview[];
}

export function InterviewSheet({ state, onClose, team, known }: Props) {
  const [editing, setEditing] = useState(false);
  const [current, setCurrent] = useState<Interview | null>(null);
  const [lastState, setLastState] = useState<SheetState>(null);

  // Reset local state whenever a different interview (or a new draft) is opened
  if (state !== lastState) {
    setLastState(state);
    setEditing(state?.kind === "create");
    setCurrent(state?.kind === "view" ? state.interview : null);
  }

  if (!state) return null;
  const title = editing ? (current ? "Edit interview" : "New interview") : current?.candidate.name ?? "";

  return (
    <Sheet open onClose={onClose} title={title}>
      {editing ? (
        <InterviewForm
          key={current?._id ?? "new"}
          initial={current}
          draft={state.kind === "create" ? state : undefined}
          team={team}
          known={known}
          onCancel={() => (current ? setEditing(false) : onClose())}
          onSaved={(saved) => {
            setCurrent(saved);
            setEditing(false);
          }}
        />
      ) : current ? (
        <InterviewDetails interview={current} onEdit={() => setEditing(true)} onChange={setCurrent} onDeleted={onClose} />
      ) : null}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ Details */

function InterviewDetails({ interview: i, onEdit, onChange, onDeleted }: { interview: Interview; onEdit: () => void; onChange: (i: Interview) => void; onDeleted: () => void }) {
  const save = useSaveInterview();
  const remove = useDeleteInterview();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const started = new Date(i.start) <= new Date();

  const setStatus = (status: Status, message: string) =>
    save.mutate(
      { id: i._id, data: { status } },
      { onSuccess: ({ interview }) => (onChange(interview), toast.success(message)), onError: (e) => toast.error(errorMessage(e)) }
    );

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteText(i));
    toast.success("Invite details copied");
  };

  return (
    <div className="space-y-6 p-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <TypeTag type={i.type} />
          <StatusTag interview={i} />
          {i.source === "booking" && <span className="rounded-md bg-lime px-2 py-0.5 text-xs font-medium text-[#0d0d0b]">Booked via link</span>}
        </div>
        <p className="mt-3 font-display text-2xl leading-tight font-semibold">{i.candidate.name}</p>
        <p className="text-sm text-muted">{[i.role, i.candidate.email].filter(Boolean).join(" · ") || "No role or email yet"}</p>
      </div>

      <dl className="divide-y divide-line rounded-xl border border-line">
        <Row icon={<Clock />} label="When">
          <span className="font-medium">{dayLabel(i.start)}</span>, {clock(i.start)}–{clock(i.end)}
          <span className="block text-xs text-subtle">
            {minutesLabel(durationOf(i.start, i.end))} · {relative(i.start)}
          </span>
        </Row>
        <Row icon={i.mode === "onsite" ? <MapPin /> : <Video />} label="Format">
          {modeLabel(i.mode)}
          {i.location && <span className="block truncate text-xs text-subtle">{i.location}</span>}
        </Row>
        <Row icon={<Users />} label="Panel">
          {i.interviewers.length ? (
            <ul className="space-y-1.5">
              {i.interviewers.map((p) => (
                <li key={p._id} className="flex items-center gap-2">
                  <Avatar person={p} className="size-6 text-[10px]" />
                  <span>{p.name}</span>
                  {p.title && <span className="text-xs text-subtle">{p.title}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-subtle">Nobody assigned</span>
          )}
        </Row>
      </dl>

      {i.notes && (
        <div>
          <p className="text-[13px] font-medium text-muted">Notes</p>
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">{i.notes}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onEdit}>
          <Pencil /> Edit
        </Button>
        <a className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[13px] font-medium hover:border-subtle hover:bg-surface-2" href={googleCalendarUrl(i)} target="_blank" rel="noreferrer">
          <CalendarPlus className="size-4" /> Google Calendar
        </a>
        <Button size="sm" onClick={() => downloadIcs(i)}>
          <Download /> .ics
        </Button>
        <Button size="sm" onClick={copyInvite}>
          <Copy /> Copy invite
        </Button>
        {i.candidate.email && (
          <a className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[13px] font-medium hover:border-subtle hover:bg-surface-2" href={`mailto:${i.candidate.email}?subject=${encodeURIComponent(`Your ${typeLabel(i.type)} interview`)}&body=${encodeURIComponent(inviteText(i))}`}>
            <Mail className="size-4" /> Email
          </a>
        )}
      </div>

      {i.status !== "cancelled" && started && <Scorecard interview={i} onSaved={onChange} />}

      <div className="flex flex-wrap gap-2 border-t border-line pt-5">
        {i.status === "scheduled" && started && (
          <Button size="sm" variant="ghost" onClick={() => setStatus("no_show", "Marked as a no-show")} loading={save.isPending}>
            <UserX /> No-show
          </Button>
        )}
        {i.status === "scheduled" && (
          <Button size="sm" variant="ghost" onClick={() => setStatus("cancelled", "Interview cancelled")} loading={save.isPending}>
            <CircleSlash /> Cancel interview
          </Button>
        )}
        {(i.status === "cancelled" || i.status === "no_show") && (
          <Button size="sm" variant="ghost" onClick={() => setStatus("scheduled", "Back on the calendar")} loading={save.isPending}>
            <RotateCcw /> Restore
          </Button>
        )}
        <Button size="sm" variant="ghost" className="ml-auto text-danger hover:text-danger" onClick={() => setConfirmDelete(true)}>
          <Trash2 /> Delete
        </Button>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this interview?"
        footer={
          <>
            <Button onClick={() => setConfirmDelete(false)} data-autofocus>
              Keep it
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() =>
                remove.mutate(i._id, {
                  onSuccess: () => (toast.success("Interview deleted"), onDeleted()),
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="px-5 py-4 text-sm text-muted">
          {typeLabel(i.type)} with <span className="font-medium text-fg">{i.candidate.name}</span> on {format(new Date(i.start), "EEE d MMM, HH:mm")}. Its scorecard goes too. This can't be undone.
        </p>
      </Dialog>
    </div>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 px-4 py-3 text-sm">
      <dt className="flex w-20 shrink-0 items-center gap-2 text-muted [&_svg]:size-4">
        {icon} {label}
      </dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------- Scorecard */

function Scorecard({ interview, onSaved }: { interview: Interview; onSaved: (i: Interview) => void }) {
  const existing = interview.feedback;
  const [open, setOpen] = useState(!existing);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [decision, setDecision] = useState<Decision | "">(existing?.decision ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const feedback = useFeedback();

  if (existing && !open) {
    const d = decisionMeta(existing.decision);
    return (
      <section className="rounded-xl border border-line p-4">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-muted">Scorecard</p>
          <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
            <Pencil /> Edit
          </Button>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg border border-line px-2.5 py-1 text-sm font-medium">
            <span className="size-2.5 rounded-full" style={{ background: d.color }} /> {d.label}
          </span>
          <span className="font-mono text-sm tnum">{existing.rating}/5</span>
        </div>
        {existing.notes && <p className="mt-3 text-sm leading-relaxed text-muted">{existing.notes}</p>}
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-fg/15 bg-surface-2/50 p-4">
      <p className="font-display text-base font-semibold">How did it go?</p>
      <div>
        <p className="text-[13px] font-medium text-muted">Overall rating</p>
        <div className="mt-1.5 flex gap-1.5" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              onClick={() => setRating(n)}
              className={cn(
                "size-9 rounded-lg border font-mono text-sm transition-colors",
                n <= rating ? "border-fg bg-fg text-bg" : "border-line bg-surface text-muted hover:border-subtle"
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-[13px] font-medium text-muted">Recommendation</p>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Recommendation">
          {DECISIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={decision === d.id}
              onClick={() => setDecision(d.id)}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-1 rounded-lg border text-xs transition-colors",
                decision === d.id ? "border-fg bg-surface font-semibold" : "border-line bg-surface text-muted hover:border-subtle"
              )}
            >
              <span className="size-2.5 rounded-full" style={{ background: d.color }} />
              {d.label}
            </button>
          ))}
        </div>
      </div>
      <Textarea label="Notes for the hiring team" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Strengths, concerns, what to probe next round" />
      <div className="flex justify-end gap-2">
        {existing && (
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        )}
        <Button
          size="sm"
          variant="ink"
          disabled={!rating || !decision}
          loading={feedback.isPending}
          onClick={() =>
            feedback.mutate(
              { id: interview._id, rating, decision, notes },
              {
                onSuccess: ({ interview: saved }) => (onSaved(saved), setOpen(false), toast.success("Scorecard saved")),
                onError: (e) => toast.error(errorMessage(e)),
              }
            )
          }
        >
          Save scorecard
        </Button>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- Form */

function InterviewForm({
  initial,
  draft,
  team,
  known,
  onCancel,
  onSaved,
}: {
  initial: Interview | null;
  draft?: { start: Date; end: Date };
  team: Interviewer[];
  known: Interview[];
  onCancel: () => void;
  onSaved: (i: Interview) => void;
}) {
  const save = useSaveInterview();
  const startAt = new Date(initial?.start ?? draft?.start ?? new Date());
  const [f, setF] = useState({
    name: initial?.candidate.name ?? "",
    email: initial?.candidate.email ?? "",
    role: initial?.role ?? "",
    type: (initial?.type ?? "screen") as InterviewType,
    mode: (initial?.mode ?? "video") as Mode,
    location: initial?.location ?? "",
    interviewers: initial?.interviewers.map((p) => p._id) ?? [],
    date: dateInput(startAt),
    time: format(startAt, "HH:mm"),
    duration: initial ? durationOf(initial.start, initial.end) : draft ? durationOf(draft.start, draft.end) : 60,
    notes: initial?.notes ?? "",
    status: (initial?.status ?? "scheduled") as Status,
  });
  const [error, setError] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const start = combine(f.date, f.time);
  const end = addMinutes(start, f.duration);
  const durations = [...new Set([...DURATIONS, f.duration])].sort((a, b) => a - b);

  // Instant warning from what's already loaded; the server double-checks on save
  const clashes = useMemo(() => {
    if (f.status !== "scheduled") return [];
    return known.filter(
      (k) =>
        k._id !== initial?._id &&
        k.status === "scheduled" &&
        new Date(k.start) < end &&
        new Date(k.end) > start &&
        (k.interviewers.some((p) => f.interviewers.includes(p._id)) || (f.email && k.candidate.email === f.email.toLowerCase()))
    );
  }, [known, f.interviewers, f.email, f.status, start, end, initial?._id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!f.name.trim()) return setError("Add the candidate's name");
    save.mutate(
      {
        id: initial?._id,
        data: {
          candidate: { name: f.name.trim(), email: f.email.trim() },
          role: f.role.trim(),
          type: f.type,
          mode: f.mode,
          location: f.location.trim(),
          interviewers: f.interviewers,
          start: start.toISOString(),
          end: end.toISOString(),
          notes: f.notes,
          ...(initial ? { status: f.status } : {}),
        },
      },
      {
        onSuccess: ({ interview }) => {
          toast.success(initial ? "Interview updated" : "Interview scheduled");
          onSaved(interview);
        },
        onError: (err) => setError(errorMessage(err)),
      }
    );
  };

  return (
    <form onSubmit={submit} className="flex h-full flex-col">
      <div className="flex-1 space-y-5 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Candidate" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Full name" data-autofocus required />
          <Input label="Candidate email" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="name@example.com" />
        </div>
        <Input label="Role" value={f.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. Backend Engineer" />

        <Segmented label="Interview type" value={f.type} onChange={(v) => set("type", v)} options={TYPES.map((t) => ({ value: t.id, label: t.label, style: typeStyle(t.id) }))} />

        <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr]">
          <Input label="Date" type="date" value={f.date} onChange={(e) => set("date", e.target.value)} required />
          <Input label="Start" type="time" step={900} value={f.time} onChange={(e) => set("time", e.target.value)} required />
          <Select label="Length" value={f.duration} onChange={(e) => set("duration", Number(e.target.value))}>
            {durations.map((d) => (
              <option key={d} value={d}>
                {minutesLabel(d)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-muted">Panel</p>
            <button type="button" onClick={() => setSuggesting((s) => !s)} className="inline-flex items-center gap-1 text-[13px] font-medium text-fg underline decoration-lime decoration-2 underline-offset-4">
              <Sparkles className="size-3.5" /> Find a time
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {team.map((p) => {
              const on = f.interviewers.includes(p._id);
              return (
                <button
                  key={p._id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("interviewers", on ? f.interviewers.filter((x) => x !== p._id) : [...f.interviewers, p._id])}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-[13px] transition-colors", on ? "border-fg bg-fg text-bg" : "border-line bg-surface text-muted hover:border-subtle")}
                >
                  <Avatar person={p} className="size-6 text-[10px] ring-0" />
                  {p.name}
                </button>
              );
            })}
            {team.length === 0 && <p className="text-sm text-subtle">Add interviewers on the Team page.</p>}
          </div>
          {suggesting && (
            <SlotFinder
              interviewers={f.interviewers}
              duration={f.duration}
              from={f.date}
              onPick={(d) => {
                set("date", dateInput(d));
                set("time", format(d, "HH:mm"));
                setSuggesting(false);
              }}
            />
          )}
        </div>

        {clashes.length > 0 && (
          <div className="flex gap-2.5 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2.5 text-sm text-warn" role="status">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">Overlaps with {clashes.length === 1 ? "another interview" : `${clashes.length} interviews`}</p>
              {clashes.slice(0, 3).map((c) => (
                <p key={c._id} className="text-xs">
                  {c.candidate.name}, {clock(c.start)}–{clock(c.end)} ({c.interviewers.map((p) => p.name).join(", ") || "same candidate"})
                </p>
              ))}
            </div>
          </div>
        )}

        <Segmented label="Format" value={f.mode} onChange={(v) => set("mode", v)} options={MODES.map((m) => ({ value: m.id, label: m.label }))} />
        <Input
          label={f.mode === "onsite" ? "Address" : f.mode === "phone" ? "Phone number" : "Meeting link"}
          value={f.location}
          onChange={(e) => set("location", e.target.value)}
          placeholder={f.mode === "onsite" ? "Office, floor, room" : f.mode === "phone" ? "+91 ..." : "https://meet..."}
        />
        <Textarea label="Notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Focus areas, materials, anything the panel should know" />
        {initial && (
          <Select label="Status" value={f.status} onChange={(e) => set("status", e.target.value as Status)}>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="sticky bottom-0 flex items-center gap-2 border-t border-line bg-surface px-5 py-3">
        <p className="mr-auto font-mono text-xs text-muted">
          {format(start, "EEE d MMM")} · {clock(start)}–{clock(end)}
        </p>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={save.isPending}>
          {initial ? "Save changes" : "Schedule"}
        </Button>
      </div>
    </form>
  );
}

function SlotFinder({ interviewers, duration, from, onPick }: { interviewers: string[]; duration: number; from: string; onPick: (d: Date) => void }) {
  const today = dateInput(new Date());
  const { data, error: failure } = useQuery({
    queryKey: ["suggest", interviewers, duration, from],
    queryFn: () =>
      api<{ days: { date: string; slots: string[] }[] }>("/interviews/suggest", {
        query: { interviewers: interviewers.join(","), duration, from: from < today ? undefined : from, days: 10 },
      }),
    staleTime: 0,
  });
  const error = failure ? errorMessage(failure) : "";

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface-2/40 p-3">
      <p className="text-xs text-muted">
        Free {minutesLabel(duration)} slots inside working hours{interviewers.length ? " where the whole panel is available" : ""}:
      </p>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {!data && !error && <p className="mt-2 text-sm text-subtle">Looking…</p>}
      {data && data.days.length === 0 && <p className="mt-2 text-sm text-subtle">No free slots in the next 10 days. Try a shorter length.</p>}
      <div className="mt-2 max-h-56 space-y-2.5 overflow-y-auto">
        {data?.days.map((d) => (
          <div key={d.date}>
            <p className="text-xs font-medium">{dayLabel(new Date(`${d.date}T12:00:00`))}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {d.slots.map((s) => (
                <button key={s} type="button" onClick={() => onPick(new Date(s))} className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs hover:border-fg hover:bg-lime hover:text-[#0d0d0b]">
                  {clock(s)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
