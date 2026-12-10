import { useDeferredValue, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart3, CalendarDays, CornerDownLeft, List, Moon, Plus, Search, Settings, TrainFront, Users } from "lucide-react";
import { useInterviews } from "@/hooks/data";
import { useTheme } from "@/context/theme";
import { clock, cn, dayLabel } from "@/lib/utils";
import type { Interview } from "@/lib/types";
import { Dialog } from "./ui/overlay";
import { Kbd, TypeTag } from "./ui/bits";

interface Item {
  id: string;
  label: string;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  run: () => void;
}

export function CommandPalette({ open, onClose, onOpenInterview, onNew }: { open: boolean; onClose: () => void; onOpenInterview: (i: Interview) => void; onNew: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const q = useDeferredValue(query.trim());
  const { data: found } = useInterviews({ q }, open && q.length >= 2);

  const close = () => {
    setQuery("");
    setActive(0);
    onClose();
  };

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => navigate(path);
    const actions: Item[] = [
      { id: "new", label: "New interview", icon: <Plus />, hint: <Kbd>N</Kbd>, run: onNew },
      { id: "cal", label: "Go to timetable", icon: <CalendarDays />, run: go("/app") },
      { id: "dep", label: "Go to departures board", icon: <TrainFront />, run: go("/app/departures") },
      { id: "list", label: "Go to interviews", icon: <List />, run: go("/app/interviews") },
      { id: "ins", label: "Go to insights", icon: <BarChart3 />, run: go("/app/insights") },
      { id: "team", label: "Go to team", icon: <Users />, run: go("/app/team") },
      { id: "set", label: "Settings and booking link", icon: <Settings />, run: go("/app/settings") },
      { id: "theme", label: "Toggle dark mode", icon: <Moon />, run: toggle },
    ].filter((a) => !q || a.label.toLowerCase().includes(q.toLowerCase()));

    const people: Item[] =
      q.length >= 2
        ? (found ?? []).slice(0, 8).map((i) => ({
            id: i._id,
            label: `${i.candidate.name}${i.role ? ` · ${i.role}` : ""}`,
            hint: (
              <span className="flex items-center gap-2">
                <TypeTag type={i.type} />
                <span className="text-xs text-muted">
                  {dayLabel(i.start)} {clock(i.start)}
                </span>
              </span>
            ),
            run: () => onOpenInterview(i),
          }))
        : [];
    return [...people, ...actions];
  }, [q, found, navigate, toggle, onNew, onOpenInterview]);

  const select = (item?: Item) => {
    if (!item) return;
    close();
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(items[active]);
    }
  };

  return (
    <Dialog open={open} onClose={close} className="max-w-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4 text-subtle" />
        <input
          data-autofocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search candidates or jump to…"
          className="h-12 flex-1 bg-transparent text-[15px] placeholder:text-subtle focus:outline-none"
          aria-label="Command"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
        />
        <Kbd>Esc</Kbd>
      </div>
      <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
        {items.map((item, idx) => (
          <li key={item.id} role="option" aria-selected={idx === active}>
            <button
              type="button"
              onMouseMove={() => setActive(idx)}
              onClick={() => select(item)}
              className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm [&_svg]:size-4 [&_svg]:text-muted", idx === active && "bg-surface-2")}
            >
              {item.icon}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.hint}
              {idx === active && <CornerDownLeft className="!size-3.5" />}
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches “{query}”.</li>}
      </ul>
    </Dialog>
  );
}
