import { useEffect, useState } from "react";

/** Current time, refreshed every `every` ms (drives the "now" line and relative labels) */
export function useNow(every = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/**
 * Global keyboard shortcuts. Keys are matched on `event.key` (case-insensitive);
 * "mod+k" means Ctrl+K or Cmd+K. Ignored while typing in a field, except mod+ combos.
 */
export function useShortcuts(map: Record<string, (e: KeyboardEvent) => void>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = (mod ? "mod+" : "") + e.key.toLowerCase();
      const handler = map[key];
      if (!handler) return;
      if (!mod && (isTyping(e.target) || e.altKey)) return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [map, enabled]);
}

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = `${title} · Panelday`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
