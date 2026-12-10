import { Suspense, useCallback, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BarChart3, CalendarDays, Copy, List, LogOut, Menu, Moon, Plus, Search, Settings, Sun, Users, X } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { ShellContext } from "@/context/shell";
import { useTeam } from "@/hooks/data";
import { useShortcuts } from "@/hooks/misc";
import type { Interview } from "@/lib/types";
import { bookingUrl, cn, roundUpTo } from "@/lib/utils";
import { addMinutes } from "date-fns";
import { Button } from "@/components/ui/button";
import { Avatar, Kbd, Logo, Spinner } from "@/components/ui/bits";
import { Dialog } from "@/components/ui/overlay";
import { InterviewSheet, type SheetState } from "@/components/InterviewSheet";
import { CommandPalette } from "@/components/CommandPalette";

const NAV = [
  { to: "/app", label: "Calendar", icon: CalendarDays, end: true },
  { to: "/app/interviews", label: "Interviews", icon: List },
  { to: "/app/insights", label: "Insights", icon: BarChart3 },
  { to: "/app/team", label: "Team", icon: Users },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

const SHORTCUTS: [string, string][] = [
  ["N", "New interview"],
  ["Ctrl / ⌘ K", "Search and commands"],
  ["T", "Jump to today (calendar)"],
  ["← →", "Previous / next week"],
  ["W  ·  D", "Week or day view"],
  ["?", "Show shortcuts"],
];

export function AppLayout() {
  const { user, loading, signOut } = useAuth();
  const { resolved, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: team = [] } = useTeam();
  const [sheet, setSheet] = useState<SheetState>(null);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [navPath, setNavPath] = useState(location.pathname);

  // Close the mobile menu after navigating
  if (navPath !== location.pathname) {
    setNavPath(location.pathname);
    setMobileNav(false);
  }

  const openInterview = useCallback((interview: Interview) => setSheet({ kind: "view", interview }), []);
  const newInterview = useCallback((start?: Date, end?: Date) => {
    const s = start ?? roundUpTo(new Date(), 30);
    setSheet({ kind: "create", start: s, end: end ?? addMinutes(s, 60) });
  }, []);
  const shell = useMemo(() => ({ openInterview, newInterview, openPalette: () => setPalette(true) }), [openInterview, newInterview]);

  const shortcuts = useMemo(
    () => ({
      n: () => newInterview(),
      "mod+k": () => setPalette(true),
      "?": () => setHelp(true),
    }),
    [newInterview]
  );
  useShortcuts(shortcuts, !sheet && !palette);

  // Every interview currently cached, for the instant conflict warning in the form
  const known = useMemo(() => {
    if (!sheet) return [];
    const seen = new Map<string, Interview>();
    queryClient.getQueriesData<Interview[]>({ queryKey: ["interviews"] }).forEach(([, list]) => list?.forEach((i) => seen.set(i._id, i)));
    return [...seen.values()];
  }, [sheet, queryClient]);

  if (loading)
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;

  const copyLink = async () => {
    await navigator.clipboard.writeText(bookingUrl(user.bookingSlug));
    toast.success("Booking link copied");
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/app" aria-label="Panelday home">
          <Logo />
        </Link>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close menu">
          <X />
        </Button>
      </div>
      <div className="space-y-2 px-3">
        <Button variant="primary" className="w-full justify-between" onClick={() => newInterview()}>
          <span className="inline-flex items-center gap-2">
            <Plus /> New interview
          </span>
          <Kbd className="border-[#0d0d0b]/20 bg-transparent text-[#0d0d0b]/70 shadow-none">N</Kbd>
        </Button>
        <button
          onClick={() => setPalette(true)}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-subtle hover:border-subtle"
        >
          <Search className="size-4" /> Search
          <Kbd className="ml-auto">Ctrl K</Kbd>
        </button>
      </div>
      <nav className="mt-4 space-y-0.5 px-3" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors [&_svg]:size-4",
                isActive ? "bg-fg font-medium text-bg" : "text-muted hover:bg-surface-2 hover:text-fg"
              )
            }
          >
            <Icon /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 p-3">
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="text-xs font-medium">Your booking link</p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-muted">/book/{user.bookingSlug}</p>
          <div className="mt-2 flex gap-1.5">
            <Button size="sm" className="flex-1" onClick={copyLink}>
              <Copy /> Copy
            </Button>
            <a href={`/book/${user.bookingSlug}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-lg border border-line px-2.5 text-[13px] font-medium hover:bg-surface-2">
              Open
            </a>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-1">
          <Avatar person={{ name: user.name, color: "ink" }} className="size-8 ring-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-subtle">{user.isDemo ? "Demo workspace" : user.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label={`Switch to ${resolved === "dark" ? "light" : "dark"} mode`}>
            {resolved === "dark" ? <Sun /> : <Moon />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={() => {
              signOut();
              navigate("/");
            }}
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-dvh flex-col">
        {user.isDemo && (
          <div className="flex shrink-0 items-center justify-center gap-2 bg-lime px-4 py-1.5 text-center text-[13px] text-[#0d0d0b]">
            <span>
              <strong className="font-semibold">Demo workspace.</strong> It's private to you and resets after 24 hours.
            </span>
            <Link to="/register" className="font-semibold underline underline-offset-2">
              Create a real one
            </Link>
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-[232px] shrink-0 border-r border-line bg-bg lg:block">{sidebar}</aside>
          {mobileNav && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="absolute inset-0 bg-[#0d0d0b]/30" onClick={() => setMobileNav(false)} />
              <aside className="relative h-full w-[260px] animate-sheet border-r border-line bg-bg">{sidebar}</aside>
            </div>
          )}
          <main className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3 lg:hidden">
              <Button variant="ghost" size="icon" onClick={() => setMobileNav(true)} aria-label="Open menu">
                <Menu />
              </Button>
              <Logo className="text-[17px]" />
              <Button variant="primary" size="icon" className="ml-auto" onClick={() => newInterview()} aria-label="New interview">
                <Plus />
              </Button>
            </div>
            <Suspense
              fallback={
                <div className="flex flex-1 items-center justify-center">
                  <Spinner />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <InterviewSheet state={sheet} onClose={() => setSheet(null)} team={team} known={known} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} onOpenInterview={openInterview} onNew={() => newInterview()} />
      <Dialog open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
        <ul className="divide-y divide-line px-5 py-2">
          {SHORTCUTS.map(([keys, what]) => (
            <li key={keys} className="flex items-center justify-between py-2.5 text-sm">
              <span>{what}</span>
              <Kbd className="px-1.5">{keys}</Kbd>
            </li>
          ))}
        </ul>
      </Dialog>
    </ShellContext.Provider>
  );
}
