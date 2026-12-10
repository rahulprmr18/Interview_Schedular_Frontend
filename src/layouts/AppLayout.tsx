import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addMinutes, format } from "date-fns";
import { ChevronDown, Copy, ExternalLink, Keyboard, LogOut, Menu, Moon, Plus, Search, Sun } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { ShellContext } from "@/context/shell";
import { useTeam } from "@/hooks/data";
import { useNow, useShortcuts } from "@/hooks/misc";
import type { Interview } from "@/lib/types";
import { bookingUrl, cn, initials, roundUpTo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd, Logo, Spinner, StationClock } from "@/components/ui/bits";
import { Dialog } from "@/components/ui/overlay";
import { InterviewSheet, type SheetState } from "@/components/InterviewSheet";
import { CommandPalette } from "@/components/CommandPalette";

const NAV = [
  { to: "/app", label: "Timetable", end: true },
  { to: "/app/departures", label: "Departures" },
  { to: "/app/interviews", label: "Interviews" },
  { to: "/app/insights", label: "Insights" },
  { to: "/app/team", label: "Team" },
  { to: "/app/settings", label: "Settings" },
];

const SHORTCUTS: [string, string][] = [
  ["N", "New interview"],
  ["Ctrl / ⌘ K", "Search and commands"],
  ["T", "Jump to today (timetable)"],
  ["← →", "Previous / next week"],
  ["W  ·  D", "Week or day view"],
  ["?", "Show shortcuts"],
];

function SignClock() {
  const now = useNow(1000);
  return (
    <span className="hidden items-center gap-2 lg:flex" aria-hidden>
      <StationClock size={26} light />
      <span className="sign text-[22px] text-white tabular-nums">{format(now, "HH:mm")}</span>
    </span>
  );
}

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
  const [menu, setMenu] = useState<"" | "user" | "nav">("");
  const [navPath, setNavPath] = useState(location.pathname);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menus after navigating
  if (navPath !== location.pathname) {
    setNavPath(location.pathname);
    setMenu("");
  }

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu("");
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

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
    setMenu("");
  };

  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      "relative flex h-14 items-center px-3 text-[14px] font-semibold transition-colors",
      isActive ? "text-white after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-signal" : "text-white/60 hover:text-white"
    );
  const menuItem = "flex w-full items-center gap-2.5 rounded-[3px] px-3 py-2 text-left text-sm hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted";

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-dvh flex-col">
        <header className="relative z-30 shrink-0 bg-[#111] text-white dark:bg-black">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5" ref={menuRef}>
            <Button variant="ghost" size="icon" className="text-white/80 hover:bg-white/10 hover:text-white md:hidden" onClick={() => setMenu(menu === "nav" ? "" : "nav")} aria-label="Menu" aria-expanded={menu === "nav"}>
              <Menu />
            </Button>
            <Link to="/app" aria-label="Panelday home" className="mr-3">
              <Logo inverted />
            </Link>
            <nav className="hidden md:flex" aria-label="Main">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={tab}>
                  {n.label}
                </NavLink>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <button onClick={() => setPalette(true)} className="hidden h-8 items-center gap-2 rounded-[4px] border border-white/20 px-2.5 text-sm text-white/70 hover:border-white/50 hover:text-white sm:flex" aria-label="Search">
                <Search className="size-4" /> <span className="hidden xl:inline">Search</span>
                <Kbd className="hidden border-white/20 bg-transparent text-white/60 xl:inline-flex">Ctrl K</Kbd>
              </button>
              <SignClock />
              <Button variant="primary" size="sm" onClick={() => newInterview()} className="ml-1">
                <Plus /> <span className="hidden sm:inline">New interview</span>
              </Button>
              <button onClick={() => setMenu(menu === "user" ? "" : "user")} className="flex items-center gap-1 rounded-[4px] p-1 hover:bg-white/10" aria-haspopup="menu" aria-expanded={menu === "user"} aria-label="Account menu">
                <span className="flex size-7 items-center justify-center rounded-[3px] bg-white text-xs font-bold text-[#111]">{initials(user.name)}</span>
                <ChevronDown className="size-4 text-white/60" />
              </button>
            </div>

            {menu === "user" && (
              <div role="menu" className="absolute top-full right-3 mt-1 w-72 animate-in rounded-md border border-line bg-surface p-1.5 text-fg shadow-2xl sm:right-5">
                <div className="px-3 py-2.5">
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
                <div className="my-1 border-t border-line" />
                <p className="sign-label px-3 pt-1.5 text-subtle">Booking link</p>
                <p className="truncate px-3 pb-1 text-xs text-muted">/book/{user.bookingSlug}</p>
                <button role="menuitem" className={menuItem} onClick={copyLink}>
                  <Copy /> Copy booking link
                </button>
                <a role="menuitem" className={menuItem} href={`/book/${user.bookingSlug}`} target="_blank" rel="noreferrer">
                  <ExternalLink /> Open booking page
                </a>
                <div className="my-1 border-t border-line" />
                <button role="menuitem" className={menuItem} onClick={toggle}>
                  {resolved === "dark" ? <Sun /> : <Moon />} {resolved === "dark" ? "Light mode" : "Dark mode"}
                </button>
                <button role="menuitem" className={menuItem} onClick={() => (setHelp(true), setMenu(""))}>
                  <Keyboard /> Keyboard shortcuts
                </button>
                <button
                  role="menuitem"
                  className={menuItem}
                  onClick={() => {
                    signOut();
                    navigate("/");
                  }}
                >
                  <LogOut /> Sign out
                </button>
              </div>
            )}
            {menu === "nav" && (
              <nav className="absolute inset-x-0 top-full animate-in border-t border-white/10 bg-[#111] p-2 md:hidden dark:bg-black" aria-label="Main">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn("sign block rounded-[3px] px-3 py-2.5 text-2xl", isActive ? "bg-signal text-white" : "text-white/80 hover:bg-white/10")}>
                    {n.label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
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
