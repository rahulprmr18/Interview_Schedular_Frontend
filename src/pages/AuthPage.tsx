import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/auth";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";
import { localTimeZone } from "@/lib/utils";
import { useDocumentTitle } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Logo } from "@/components/ui/bits";

const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/app");

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, signIn, startDemo } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "form" | "demo">("");
  useDocumentTitle(mode === "login" ? "Log in" : "Create a workspace");

  if (user && !busy) return <Navigate to={next} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy("form");
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, timezone: localTimeZone() };
      const { token, user: me } = await api<{ token: string; user: User }>(`/auth/${mode}`, { method: "POST", body });
      signIn(token, me);
      toast.success(mode === "login" ? `Welcome back, ${me.name.split(" ")[0]}` : "Workspace created");
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const demo = async () => {
    setBusy("demo");
    try {
      await startDemo();
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="graph flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <Link to="/" className="mb-8" aria-label="Panelday home">
        <Logo className="text-[22px]" />
      </Link>
      <div className="w-full max-w-sm animate-in rounded-2xl border border-line bg-surface p-6 shadow-[0_30px_80px_-40px_rgb(13_13_11/0.35)] sm:p-7">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Log in to Panelday" : "Create your workspace"}</h1>
        <p className="mt-1 text-sm text-muted">{mode === "login" ? "Pick up your hiring week where you left it." : "Free. Your booking link is ready the moment you sign up."}</p>

        <button
          onClick={demo}
          disabled={Boolean(busy)}
          className="group mt-6 flex w-full items-center justify-between rounded-xl border border-dashed border-fg/40 px-4 py-3 text-left transition-colors hover:border-fg hover:bg-lime/40 disabled:opacity-60"
        >
          <span>
            <span className="block text-sm font-semibold">{busy === "demo" ? "Setting up your sandbox…" : "Just looking? Open a demo"}</span>
            <span className="block text-xs text-muted">Pre-filled, private to you, gone in 24 hours</span>
          </span>
          <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-subtle">
          <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          {mode === "register" && <Input label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" required />}
          <Input label="Work email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required />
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
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" variant="ink" size="lg" className="w-full" loading={busy === "form"}>
            {mode === "login" ? "Log in" : "Create workspace"}
          </Button>
        </form>
      </div>
      <p className="mt-6 text-sm text-muted">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link to={mode === "login" ? "/register" : "/login"} className="font-medium text-fg underline decoration-lime decoration-2 underline-offset-4">
          {mode === "login" ? "Create a workspace" : "Log in"}
        </Link>
      </p>
    </div>
  );
}
