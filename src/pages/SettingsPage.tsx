import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, ExternalLink } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { Availability, User } from "@/lib/types";
import { WEEKDAYS } from "@/lib/meta";
import { bookingUrl, cn, minutesLabel } from "@/lib/utils";
import { useAuth } from "@/context/auth";
import { useDocumentTitle } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";

const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const ORDER = [1, 2, 3, 4, 5, 6, 0];

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-line py-8 md:grid-cols-[240px_1fr]">
      <div>
        <h2 className="sign text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="rounded-md border border-line bg-surface p-5">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  useDocumentTitle("Settings");
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const savedZone = user!.timezone;
  // Browsers list some zones under older names (Chrome: Asia/Calcutta for Asia/Kolkata), so make sure the saved one is
  // always an option; otherwise the select falls back to the first zone and saving the profile would quietly change it
  const zones = useMemo(() => {
    const all = Intl.supportedValuesOf("timeZone");
    return all.includes(savedZone) ? all : [...all, savedZone].sort();
  }, [savedZone]);
  const [profile, setProfile] = useState({ name: user!.name, timezone: user!.timezone });
  const [hours, setHours] = useState<Availability>(user!.availability);
  const [booking, setBooking] = useState({ bookingSlug: user!.bookingSlug, bookingIntro: user!.bookingIntro });

  const save = useMutation({
    mutationFn: (body: Partial<User>) => api<{ user: User }>("/auth/me", { method: "PATCH", body }),
    onSuccess: ({ user: next }) => {
      setUser(next);
      qc.invalidateQueries({ queryKey: ["insights"] });
      toast.success("Saved");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const link = bookingUrl(user!.bookingSlug);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="sign text-5xl">Settings</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Your working hours shape the slot finder and the times candidates can book.</p>

        <Section title="Profile" description="Your name is shown to candidates on your booking page.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            <Select label="Timezone" value={profile.timezone} onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </div>
          <div className="mt-5 flex justify-end">
            <Button variant="ink" loading={save.isPending} onClick={() => save.mutate(profile)}>
              Save profile
            </Button>
          </div>
        </Section>

        <Section title="Working hours" description="Interviews outside these hours are greyed out on the calendar and never suggested.">
          <p className="sign-label text-muted">Days</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ORDER.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={hours.days.includes(d)}
                onClick={() => setHours({ ...hours, days: toggle(hours.days, d) })}
                className={cn("h-9 w-12 rounded-lg border text-sm transition-colors", hours.days.includes(d) ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-subtle")}
              >
                {WEEKDAYS[d]}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Select label="From" value={hours.start} onChange={(e) => setHours({ ...hours, start: e.target.value })}>
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
            <Select label="Until" value={hours.end} onChange={(e) => setHours({ ...hours, end: e.target.value })}>
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
            <Select label="Buffer between interviews" value={hours.buffer} onChange={(e) => setHours({ ...hours, buffer: Number(e.target.value) })}>
              {[0, 5, 10, 15, 30].map((b) => (
                <option key={b} value={b}>
                  {b ? minutesLabel(b) : "None"}
                </option>
              ))}
            </Select>
          </div>
          <div className="mt-5 flex justify-end">
            <Button variant="ink" loading={save.isPending} onClick={() => save.mutate({ availability: hours })}>
              Save hours
            </Button>
          </div>
        </Section>

        <Section title="Booking link" description="Send this to candidates so they can pick a slot themselves. It only offers times you're free.">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2/50 p-2 pl-3">
            <span className="min-w-0 flex-1 truncate text-sm">{link}</span>
            <Button
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                toast.success("Link copied");
              }}
            >
              <Copy /> Copy
            </Button>
            <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[13px] font-medium hover:bg-surface-2">
              <ExternalLink className="size-4" /> Preview
            </a>
          </div>
          <div className="mt-5 space-y-4">
            <Input
              label="Link address"
              value={booking.bookingSlug}
              onChange={(e) => setBooking({ ...booking, bookingSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
              hint="Lowercase letters, numbers and dashes."
            />
            <Textarea label="Message to candidates" value={booking.bookingIntro} maxLength={280} onChange={(e) => setBooking({ ...booking, bookingIntro: e.target.value })} placeholder="A line about what the call covers" />
            <div>
              <p className="sign-label text-muted">Lengths candidates can choose</p>
              <div className="mt-1.5 flex gap-1.5">
                {[15, 30, 45, 60].map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={hours.durations.includes(d)}
                    onClick={() => setHours({ ...hours, durations: toggle(hours.durations, d) })}
                    className={cn("h-9 rounded-lg border px-3 text-sm transition-colors", hours.durations.includes(d) ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-subtle")}
                  >
                    {d} min
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <Button variant="ink" loading={save.isPending} onClick={() => save.mutate({ ...booking, availability: hours })}>
              Save booking page
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
}
