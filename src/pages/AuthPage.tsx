import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuth } from "@/context/auth";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";
import { localTimeZone } from "@/lib/utils";
import { useDocumentTitle, useNow } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Logo, StationClock } from "@/components/ui/bits";
import { SplitFlap } from "@/components/board/SplitFlap";

const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/app");

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const now = useNow(1000);
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useDocumentTitle(mode === "login" ? "Log in" : "Create a workspace");

  if (user && !busy) return <Navigate to={next} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, timezone: localTimeZone() };
      const { token, user: me } = await api<{ token: string; user: User }>(`/auth/${mode}`, { method: "POST", body });
      signIn(token, me);
      toast.success(mode === "login" ? `Welcome back, ${me.name.split(" ")[0]}` : "Workspace created");
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-[#111] text-white dark:bg-black">
        <div className="flex h-14 items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Panelday home">
            <Logo inverted />
          </Link>
          <span className="flex items-center gap-2 lg:hidden" aria-hidden>
            <StationClock size={24} light />
            <span className="sign text-xl tabular-nums">{format(now, "HH:mm")}</span>
          </span>
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-[1fr_minmax(0,600px)]">
        <div className="flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-sm animate-in">
            <p className="sign-label text-signal">{mode === "login" ? "Staff entrance" : "New workspace"}</p>
            <h1 className="sign mt-2 text-6xl">{mode === "login" ? "Log in" : "Get on board"}</h1>
            <p className="mt-2 text-sm text-muted">
              {mode === "login" ? "Pick up your hiring week where you left it." : "Free. Your timetable and booking link are ready the moment you sign up."}
            </p>

            <form onSubmit={submit} className="mt-8 space-y-4 border-t-2 border-rule pt-6">
              {mode === "register" && (
                <Input label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required />
              )}
              <Input
                label="Work email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="email"
                required
              />
              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                hint={mode === "register" ? "At least 8 characters" : undefined}
                required
              />
              {error && (
                <p role="alert" className="rounded-[4px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
                  {error}
                </p>
              )}
              <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
                {mode === "login" ? "Log in" : "Create workspace"}
              </Button>
            </form>

            <p className="mt-6 text-sm text-muted">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <Link
                to={mode === "login" ? "/register" : "/login"}
                className="font-semibold text-fg underline decoration-signal decoration-2 underline-offset-4"
              >
                {mode === "login" ? "Create a workspace" : "Log in"}
              </Link>
            </p>
          </div>
        </div>

        <aside className="hidden flex-col justify-between bg-board p-10 text-board-text lg:flex" aria-hidden>
          <div className="flex items-center justify-between">
            <p className="sign-label text-board-dim">Platform 0 · {mode === "login" ? "Staff only" : "New services"}</p>
            <p className="sign-label text-board-amber">{format(now, "EEE d MMM")}</p>
          </div>
          <StationClock size={320} light className="mx-auto" />
          <div>
            <SplitFlap text={mode === "login" ? "Welcome back" : "All aboard"} length={12} className="text-[30px]" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-board-dim">
              {mode === "login"
                ? "Today's departures, feedback that's due and the next free slot for your panel are waiting on the other side."
                : "Add your panel, share your booking link and watch the board fill up. Conflicts get caught before anyone double-books."}
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
