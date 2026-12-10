import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import type { Insights, Interview, InterviewInput, Interviewer } from "@/lib/types";

export const qk = {
  interviews: (params: Record<string, string | undefined>) => ["interviews", params] as const,
  interviewsAll: ["interviews"] as const,
  team: ["team"] as const,
  insights: ["insights"] as const,
};

export function useInterviews(params: { from?: string; to?: string; status?: string; type?: string; q?: string; interviewer?: string }, enabled = true) {
  return useQuery({
    queryKey: qk.interviews(params),
    queryFn: async () => (await api<{ interviews: Interview[] }>("/interviews", { query: params })).interviews,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export const useTeam = () =>
  useQuery({
    queryKey: qk.team,
    queryFn: async () => (await api<{ interviewers: Interviewer[] }>("/interviewers")).interviewers,
  });

export const useInsights = () =>
  useQuery({
    queryKey: qk.insights,
    queryFn: () => api<Insights>("/insights"),
  });

/** After any change, refresh every view that shows interviews */
function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: qk.interviewsAll });
    qc.invalidateQueries({ queryKey: qk.insights });
    qc.invalidateQueries({ queryKey: qk.team });
  };
}

export function useSaveInterview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Partial<InterviewInput> }) =>
      id
        ? api<{ interview: Interview }>(`/interviews/${id}`, { method: "PATCH", body: data })
        : api<{ interview: Interview }>("/interviews", { method: "POST", body: data }),
    onSuccess: refresh,
  });
}

/**
 * Drag-to-reschedule: move the block immediately, roll back with the server's reason if it clashes.
 */
export function useMoveInterview() {
  const qc = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, start, end }: { id: string; start: string; end: string }) =>
      api<{ interview: Interview }>(`/interviews/${id}`, { method: "PATCH", body: { start, end } }),
    onMutate: async ({ id, start, end }) => {
      await qc.cancelQueries({ queryKey: qk.interviewsAll });
      const snapshot = qc.getQueriesData<Interview[]>({ queryKey: qk.interviewsAll });
      qc.setQueriesData<Interview[]>({ queryKey: qk.interviewsAll }, (list) => list?.map((i) => (i._id === id ? { ...i, start, end } : i)));
      return { snapshot };
    },
    onError: (e, _vars, ctx) => {
      ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(errorMessage(e));
    },
    onSuccess: () => toast.success("Rescheduled"),
    onSettled: refresh,
  });
}

export function useDeleteInterview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => api<{ message: string }>(`/interviews/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}

export function useFeedback() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; rating: number; decision: string; notes: string }) =>
      api<{ interview: Interview }>(`/interviews/${id}/feedback`, { method: "PUT", body }),
    onSuccess: refresh,
  });
}
