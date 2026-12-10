import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { Interviewer, PersonColor } from "@/lib/types";
import { PERSON_COLORS } from "@/lib/meta";
import { cn, minutesLabel, plural } from "@/lib/utils";
import { qk, useTeam } from "@/hooks/data";
import { useDocumentTitle } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Dialog } from "@/components/ui/overlay";
import { Avatar, Empty, Skeleton } from "@/components/ui/bits";

const COLORS = Object.keys(PERSON_COLORS) as PersonColor[];

function PersonDialog({ person, onClose }: { person: Interviewer | null | undefined; onClose: () => void }) {
  const qc = useQueryClient();
  const editing = Boolean(person);
  const [form, setForm] = useState({ name: person?.name ?? "", email: person?.email ?? "", title: person?.title ?? "", color: person?.color ?? ("sky" as PersonColor) });
  const save = useMutation({
    mutationFn: () =>
      person ? api(`/interviewers/${person._id}`, { method: "PATCH", body: form }) : api("/interviewers", { method: "POST", body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.team });
      qc.invalidateQueries({ queryKey: qk.interviewsAll });
      toast.success(editing ? "Saved" : `${form.name} added to the team`);
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Dialog
      open={person !== undefined}
      onClose={onClose}
      title={editing ? "Edit interviewer" : "Add an interviewer"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} disabled={!form.name.trim()} onClick={() => save.mutate()}>
            {editing ? "Save" : "Add"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3">
          <Avatar person={{ name: form.name || "?", color: form.color }} className="size-11 text-sm ring-0" />
          <div className="flex gap-1.5" role="radiogroup" aria-label="Colour">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={form.color === c}
                aria-label={c}
                onClick={() => setForm({ ...form, color: c })}
                className={cn("size-7 rounded-full", PERSON_COLORS[c], form.color === c ? "ring-2 ring-fg ring-offset-2 ring-offset-surface" : "")}
              />
            ))}
          </div>
        </div>
        <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-autofocus />
        <Input label="Job title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Staff Engineer" />
        <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} hint="Used in calendar invites you copy or download." />
      </div>
    </Dialog>
  );
}

export default function TeamPage() {
  useDocumentTitle("Team");
  const qc = useQueryClient();
  const { data: team, isLoading } = useTeam();
  const [editing, setEditing] = useState<Interviewer | null | undefined>(undefined);
  const [removing, setRemoving] = useState<Interviewer | null>(null);
  const maxMinutes = Math.max(60, ...(team ?? []).map((p) => p.minutes ?? 0));

  const remove = useMutation({
    mutationFn: (id: string) => api<{ message: string }>(`/interviewers/${id}`, { method: "DELETE" }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: qk.team });
      qc.invalidateQueries({ queryKey: qk.interviewsAll });
      toast.success(d.message);
      setRemoving(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Team</h1>
            <p className="mt-1 text-sm text-muted">The people who sit on interview panels. Panelday stops anyone being booked twice.</p>
          </div>
          <Button variant="primary" onClick={() => setEditing(null)}>
            <Plus /> Add interviewer
          </Button>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
          ) : !team?.length ? (
            <Empty icon={<Users />} title="No interviewers yet" action={<Button variant="primary" onClick={() => setEditing(null)}>Add the first one</Button>}>
              Add the people who run interviews so you can put them on panels.
            </Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((p) => (
                <li key={p._id} className="group rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start gap-3">
                    <Avatar person={p} className="size-10 text-sm ring-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-sm text-muted">{p.title || "Interviewer"}</p>
                    </div>
                    <div className="flex opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                      <Button variant="ghost" size="icon" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setRemoving(p)} aria-label={`Remove ${p.name}`}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-5">
                    <div className="flex justify-between text-xs text-muted">
                      <span>Next 7 days</span>
                      <span className="font-mono tnum">
                        {plural(p.upcoming ?? 0, "interview")} · {minutesLabel(p.minutes ?? 0)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-fg" style={{ width: `${((p.minutes ?? 0) / maxMinutes) * 100}%` }} />
                    </div>
                  </div>
                  {p.email && <p className="mt-3 truncate font-mono text-xs text-subtle">{p.email}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {editing !== undefined && <PersonDialog key={editing?._id ?? "new"} person={editing} onClose={() => setEditing(undefined)} />}
      <Dialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        footer={
          <>
            <Button onClick={() => setRemoving(null)} data-autofocus>
              Cancel
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => removing && remove.mutate(removing._id)}>
              Remove
            </Button>
          </>
        }
      >
        <p className="px-5 py-4 text-sm text-muted">They'll be taken off every panel they're on. The interviews themselves stay.</p>
      </Dialog>
    </div>
  );
}
