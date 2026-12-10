import { useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, endOfDay, format, startOfDay } from "date-fns";
import { Maximize2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Interview } from "@/lib/types";
import { typeCode } from "@/lib/meta";
import { minutesLabel } from "@/lib/utils";
import { useShell } from "@/context/shell";
import { useDocumentTitle, useNow } from "@/hooks/misc";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/bits";
import { DepartureBoard } from "@/components/board/DepartureBoard";

/** Interviews for one calendar day, refreshed every minute so the board stays live */
function useDay(day: Date) {
  const from = startOfDay(day).toISOString();
  const to = endOfDay(day).toISOString();
  return useQuery({
    queryKey: ["interviews", { from, to, board: "1" }],
    queryFn: async () => (await api<{ interviews: Interview[] }>("/interviews", { query: { from, to } })).interviews,
    refetchInterval: 60_000,
  });
}

export default function DeparturesPage() {
  useDocumentTitle("Departures");
  const shell = useShell();
  const now = useNow(30_000);
  const today = useMemo(() => startOfDay(new Date()), []);
  const tomorrow = addDays(today, 1);
  const todayQ = useDay(today);
  const tomorrowQ = useDay(tomorrow);
  const boardRef = useRef<HTMLDivElement>(null);

  const next = (todayQ.data ?? []).find((i) => i.status === "scheduled" && new Date(i.start) > now);
  const untilNext = next ? Math.max(1, Math.round((new Date(next.start).getTime() - now.getTime()) / 60_000)) : 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="sign-label text-signal">Live board · {format(today, "EEEE d MMMM")}</p>
            <h1 className="sign mt-1 text-5xl">Departures</h1>
            <p className="mt-2 text-sm text-muted">
              {next ? (
                <>
                  Next departure in <strong className="text-fg">{minutesLabel(untilNext)}</strong>: {next.candidate.name} on line {typeCode(next.type)}.
                </>
              ) : (
                "No more departures today."
              )}{" "}
              Put this page on a lobby screen so the panel knows who's next.
            </p>
          </div>
          <Button onClick={() => boardRef.current?.requestFullscreen?.()}>
            <Maximize2 /> Full screen
          </Button>
        </div>

        <div ref={boardRef} className="mt-6 bg-bg [&:fullscreen]:flex [&:fullscreen]:items-center [&:fullscreen]:p-8">
          {todayQ.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <DepartureBoard className="w-full" interviews={todayQ.data ?? []} subtitle="Interviews today" onSelect={shell.openInterview} />
          )}
        </div>

        <div className="mt-10">
          {tomorrowQ.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <DepartureBoard
              showClock={false}
              interviews={tomorrowQ.data ?? []}
              title="Tomorrow"
              subtitle={format(tomorrow, "EEEE d MMMM")}
              onSelect={shell.openInterview}
              emptyText="No services scheduled"
            />
          )}
        </div>
      </div>
    </div>
  );
}
