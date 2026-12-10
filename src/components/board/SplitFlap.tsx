import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-. ";
const FRAME_MS = 42;
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A row of split-flap cells. When `text` changes, every cell flips through random characters
 * and lands on its target, left to right, like a station departure board.
 */
export function SplitFlap({ text, length, delay = 0, className, cellClassName }: { text: string; length: number; delay?: number; className?: string; cellClassName?: string }) {
  const target = text.toUpperCase().slice(0, length).padEnd(length, " ");
  const reduced = reducedMotion();
  const [shown, setShown] = useState(() => " ".repeat(length));
  const [tick, setTick] = useState(0);
  const shownRef = useRef(shown);

  useEffect(() => {
    if (reduced) return;
    const from = shownRef.current;
    // Each cell spins for a while before landing; later cells land later
    const spins = Array.from({ length }, (_, i) => (from[i] === target[i] ? 0 : 6 + i * 1.4 + Math.random() * 4));
    let frame = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        frame += 1;
        let done = true;
        const next = Array.from({ length }, (_, i) => {
          if (frame >= spins[i]) return target[i];
          done = false;
          return CHARSET[Math.floor(Math.random() * CHARSET.length)];
        }).join("");
        shownRef.current = next;
        setShown(next);
        setTick((t) => t + 1);
        if (done) clearInterval(timer);
      }, FRAME_MS);
    }, delay);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [target, length, delay, reduced]);

  const display = reduced ? target : shown;
  return (
    <span className={cn("inline-flex gap-[2px]", className)}>
      <span className="sr-only">{text}</span>
      {[...display].map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            "sign relative inline-flex h-[1.55em] w-[1.02em] items-center justify-center overflow-hidden rounded-[2px] bg-board-cell text-[1em] leading-none",
            "after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-black/70",
            cellClassName
          )}
        >
          <span key={`${tick}-${ch}`} className={ch !== target[i] ? "animate-flap" : undefined}>
            {ch === " " ? " " : ch}
          </span>
        </span>
      ))}
    </span>
  );
}
