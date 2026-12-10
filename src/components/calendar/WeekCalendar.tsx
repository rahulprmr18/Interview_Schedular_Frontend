import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { addMinutes, format, isSameDay, isToday, startOfDay } from "date-fns";
import { Check, CircleSlash, UserX } from "lucide-react";
import type { Availability, Interview } from "@/lib/types";
import { typeLabel, typeStyle } from "@/lib/meta";
import { layoutDay } from "@/lib/layout";
import { clock, cn } from "@/lib/utils";
import { useNow } from "@/hooks/misc";
import { AvatarStack, LineBadge } from "../ui/bits";

const SNAP = 15;
const DAY_MIN = 24 * 60;

type Drag =
  | { kind: "create"; day: number; anchor: number; current: number }
  | { kind: "move"; id: string; day: number; start: number; duration: number; grab: number; moved: boolean }
  | { kind: "resize"; id: string; day: number; start: number; end: number; moved: boolean };

interface Props {
  days: Date[];
  interviews: Interview[];
  availability?: Pick<Availability, "days" | "start" | "end">;
  readOnly?: boolean;
  hourHeight?: number;
  scrollToHour?: number;
  onCreate?: (start: Date, end: Date) => void;
  onOpen?: (interview: Interview) => void;
  onMove?: (interview: Interview, start: Date, end: Date) => void;
  className?: string;
}

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
const snap = (m: number) => Math.round(m / SNAP) * SNAP;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export function WeekCalendar({ days, interviews, availability, readOnly, hourHeight = 56, scrollToHour, onCreate, onOpen, onMove, className }: Props) {
  const now = useNow(30_000);
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const pxPerMin = hourHeight / 60;
  const cols = days.length;

  const update = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  // Start the view around the working day (or just before "now")
  useLayoutEffect(() => {
    const hour = scrollToHour ?? Math.max(0, Math.min(new Date().getHours() - 1, availability ? toMinutes(availability.start) / 60 : 8));
    if (scroller.current) scroller.current.scrollTop = Math.max(0, hour * hourHeight - 14); // keep the first hour label in view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape cancels an in-progress drag
  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && update(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drag]);

  const byDay = useMemo(
    () =>
      days.map((day) =>
        layoutDay(
          interviews.filter((i) => isSameDay(new Date(i.start), day)),
          (i) => [minutesOf(new Date(i.start)), Math.max(minutesOf(new Date(i.start)) + SNAP, minutesOf(new Date(i.end)) || DAY_MIN)]
        )
      ),
    [days, interviews]
  );

  const pointToSlot = (e: React.PointerEvent) => {
    const rect = grid.current!.getBoundingClientRect();
    const day = clamp(Math.floor(((e.clientX - rect.left) / rect.width) * cols), 0, cols - 1);
    const minute = clamp((e.clientY - rect.top) / pxPerMin, 0, DAY_MIN);
    return { day, minute };
  };

  const startCreate = (e: React.PointerEvent) => {
    if (readOnly || !onCreate || e.button !== 0) return;
    const { day, minute } = pointToSlot(e);
    const anchor = Math.floor(minute / SNAP) * SNAP;
    grid.current!.setPointerCapture(e.pointerId);
    update({ kind: "create", day, anchor, current: anchor + SNAP });
  };

  const startMove = (e: React.PointerEvent, i: Interview, resize: boolean) => {
    e.stopPropagation();
    // A click after a drag may land on the grid (pointer capture), so clear any stale flag here
    suppressClick.current = false;
    // Touch taps open the interview; dragging on touch would fight page scrolling
    if (readOnly || !onMove || e.button !== 0 || e.pointerType === "touch" || i.status === "cancelled") return;
    const { day, minute } = pointToSlot(e);
    const start = minutesOf(new Date(i.start));
    const end = minutesOf(new Date(i.end)) || DAY_MIN;
    grid.current!.setPointerCapture(e.pointerId);
    update(resize ? { kind: "resize", id: i._id, day, start, end, moved: false } : { kind: "move", id: i._id, day, start, duration: end - start, grab: minute - start, moved: false });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const { day, minute } = pointToSlot(e);
    if (d.kind === "create") update({ ...d, current: snap(minute) });
    if (d.kind === "move") {
      const start = clamp(snap(minute - d.grab), 0, DAY_MIN - d.duration);
      const moved = d.moved || start !== d.start || day !== d.day;
      update({ ...d, day, start, moved });
    }
    if (d.kind === "resize") {
      const end = clamp(snap(minute), d.start + SNAP, DAY_MIN);
      update({ ...d, end, moved: d.moved || end !== d.end });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    update(null);
    if (!d) return;
    grid.current?.releasePointerCapture?.(e.pointerId);
    const base = startOfDay(days[d.day]);

    if (d.kind === "create") {
      const isClick = Math.abs(d.current - d.anchor) <= SNAP;
      const from = isClick ? d.anchor : Math.min(d.anchor, d.current);
      const to = isClick ? d.anchor + 60 : Math.max(d.anchor, d.current);
      onCreate?.(addMinutes(base, from), addMinutes(base, Math.max(to, from + SNAP)));
      return;
    }
    const interview = interviews.find((i) => i._id === d.id);
    if (!interview) return;
    // Pointer capture sends the browser's click to the grid, not the block, so handle the click here.
    // The block's own onClick stays for keyboard users; this flag stops a double open if both fire.
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    if (!d.moved) {
      onOpen?.(interview);
      return;
    }
    if (d.kind === "move") onMove?.(interview, addMinutes(base, d.start), addMinutes(base, d.start + d.duration));
    if (d.kind === "resize") onMove?.(interview, new Date(interview.start), addMinutes(startOfDay(new Date(interview.start)), d.end));
  };

  const working = availability ? { start: toMinutes(availability.start), end: toMinutes(availability.end) } : null;
  const nowMinute = minutesOf(now);
  const columns = `56px repeat(${cols}, minmax(0, 1fr))`;

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {/* Day headers */}
      <div className="grid shrink-0 border-b-2 border-rule bg-surface" style={{ gridTemplateColumns: columns }}>
        <div className="sign-label flex items-end justify-center pb-2 text-[10px] text-subtle">{format(now, "OOO")}</div>
        {days.map((day) => (
          <div key={day.toISOString()} className={cn("flex items-center gap-2 border-l border-line px-3 py-2", isToday(day) && "bg-signal text-white")}>
            <span className="sign text-[26px] leading-none">{format(day, "d")}</span>
            <span className={cn("sign-label leading-tight", isToday(day) ? "text-white/85" : "text-muted")}>
              {format(day, "EEE")}
              <span className="block font-semibold tracking-normal normal-case opacity-80">{format(day, "MMM")}</span>
            </span>
          </div>
        ))}
      </div>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid" style={{ gridTemplateColumns: columns, height: 24 * hourHeight }}>
          {/* Hour gutter */}
          <div className="relative select-none">
            {Array.from({ length: 23 }, (_, h) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] font-semibold text-muted" style={{ top: (h + 1) * hourHeight }}>
                {String(h + 1).padStart(2, "0")}:00
              </span>
            ))}
            {days.some((d) => isToday(d)) && (
              <span className="absolute right-1 z-20 -translate-y-1/2 rounded-[2px] bg-signal px-1 text-[11px] font-bold text-white" style={{ top: nowMinute * pxPerMin }}>
                {clock(now)}
              </span>
            )}
          </div>

          {/* Day columns */}
          <div
            ref={grid}
            className={cn("relative grid", !readOnly && onCreate && "cursor-crosshair")}
            style={{
              gridColumn: `span ${cols} / span ${cols}`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              backgroundImage: `linear-gradient(to bottom, var(--line) 1px, transparent 1px)`,
              backgroundSize: `100% ${hourHeight}px`,
            }}
            onPointerDown={startCreate}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => update(null)}
          >
            {days.map((day, dayIndex) => {
              const workingDay = availability ? availability.days.includes(day.getDay()) : true;
              const today = isToday(day);
              return (
                <div key={day.toISOString()} className="relative border-l border-line">
                  {/* Off-hours shading */}
                  {working &&
                    (workingDay ? (
                      <>
                        <div className="hatch pointer-events-none absolute inset-x-0 top-0 bg-closed/60" style={{ height: working.start * pxPerMin }} />
                        <div className="hatch pointer-events-none absolute inset-x-0 bottom-0 bg-closed/60" style={{ top: working.end * pxPerMin }} />
                      </>
                    ) : (
                      <div className="hatch pointer-events-none absolute inset-0 bg-closed/60" />
                    ))}

                  {byDay[dayIndex].map(({ item: i, column, columns: n }) => {
                    const start = minutesOf(new Date(i.start));
                    const end = minutesOf(new Date(i.end)) || DAY_MIN;
                    const height = Math.max(SNAP, end - start) * pxPerMin;
                    const dragging = drag && drag.kind !== "create" && drag.id === i._id;
                    const past = new Date(i.end) < now;
                    const feedbackDue = past && i.status === "scheduled";
                    return (
                      <button
                        key={i._id}
                        type="button"
                        style={{
                          ...typeStyle(i.type),
                          top: start * pxPerMin + 1,
                          height: height - 2,
                          left: `calc(${(column / n) * 100}% + 2px)`,
                          width: `calc(${100 / n}% - 4px)`,
                        }}
                        className={cn(
                          "group absolute z-10 overflow-hidden rounded-[3px] border-l-4 border-[var(--l)] bg-[color-mix(in_srgb,var(--l)_14%,var(--surface))] px-1.5 text-left text-fg ring-1 ring-surface transition-[opacity,box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-signal",
                          !readOnly && "hover:shadow-md active:cursor-grabbing",
                          dragging && "opacity-30",
                          i.status === "cancelled" && "opacity-55 [background-image:repeating-linear-gradient(135deg,transparent_0_6px,rgb(0_0_0/0.06)_6px_8px)]",
                          i.status === "no_show" && "outline-2 -outline-offset-2 outline-danger outline-dashed",
                          past && i.status === "completed" && "opacity-80"
                        )}
                        onPointerDown={(e) => startMove(e, i, false)}
                        onClick={() => {
                          if (suppressClick.current) {
                            suppressClick.current = false;
                            return;
                          }
                          onOpen?.(i);
                        }}
                        aria-label={`${typeLabel(i.type)} with ${i.candidate.name}, ${clock(i.start)} to ${clock(i.end)}`}
                      >
                        <span className={cn("flex items-center gap-1 truncate pt-0.5 text-[12.5px] leading-tight font-bold", i.status === "cancelled" && "line-through")}>
                          {height > 24 && <LineBadge type={i.type} className="h-4 min-w-6 text-[11px]" />}
                          {i.status === "completed" && <Check className="size-3 shrink-0" />}
                          {i.status === "no_show" && <UserX className="size-3 shrink-0" />}
                          {i.status === "cancelled" && <CircleSlash className="size-3 shrink-0" />}
                          {feedbackDue && <span className="size-1.5 shrink-0 rounded-full bg-warn" title="Feedback due" />}
                          <span className="truncate">{i.candidate.name}</span>
                        </span>
                        {height > 34 && (
                          <span className="block truncate text-[11px] leading-snug font-medium text-muted">
                            {clock(i.start)}–{clock(i.end)} · {typeLabel(i.type)}
                          </span>
                        )}
                        {height > 70 && i.interviewers.length > 0 && <AvatarStack people={i.interviewers} className="mt-1.5" />}
                        {!readOnly && i.status !== "cancelled" && (
                          <span
                            className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
                            onPointerDown={(e) => startMove(e, i, true)}
                            aria-hidden
                          />
                        )}
                      </button>
                    );
                  })}

                  {/* Live previews while dragging */}
                  {drag?.kind === "create" && drag.day === dayIndex && (
                    <Ghost top={Math.min(drag.anchor, drag.current)} bottom={Math.max(drag.anchor, drag.current, drag.anchor + SNAP)} pxPerMin={pxPerMin} label="New interview" />
                  )}
                  {drag?.kind === "move" && drag.moved && drag.day === dayIndex && (
                    <Ghost top={drag.start} bottom={drag.start + drag.duration} pxPerMin={pxPerMin} label={interviews.find((i) => i._id === drag.id)?.candidate.name} />
                  )}
                  {drag?.kind === "resize" && drag.moved && drag.day === dayIndex && (
                    <Ghost top={drag.start} bottom={drag.end} pxPerMin={pxPerMin} label={interviews.find((i) => i._id === drag.id)?.candidate.name} />
                  )}

                  {today && (
                    <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: nowMinute * pxPerMin }}>
                      <div className="relative h-0.5 bg-signal">
                        <span className="absolute -top-[4px] -left-[4px] size-2.5 rounded-full bg-signal" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Ghost({ top, bottom, pxPerMin, label }: { top: number; bottom: number; pxPerMin: number; label?: string }) {
  const base = startOfDay(new Date());
  return (
    <div
      className="pointer-events-none absolute inset-x-1 z-30 rounded-[3px] border-2 border-dashed border-signal bg-signal/10 px-1.5 py-0.5 text-fg shadow-lg backdrop-blur-[1px]"
      style={{ top: top * pxPerMin, height: Math.max(SNAP, bottom - top) * pxPerMin }}
    >
      <p className="truncate text-[12px] font-semibold">{label}</p>
      <p className="text-[11px] font-semibold">
        {clock(addMinutes(base, top))}–{clock(addMinutes(base, bottom))}
      </p>
    </div>
  );
}
