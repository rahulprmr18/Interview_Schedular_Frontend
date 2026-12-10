import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError, TOKEN_KEY } from "@/lib/api";
import type { User } from "@/lib/types";
import { localTimeZone } from "@/lib/utils";

interface AuthValue {
  user: User | null;
  loading: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
  setUser: (user: User) => void;
  startDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const signIn = useCallback(
    (token: string, next: User) => {
      localStorage.setItem(TOKEN_KEY, token);
      queryClient.clear();
      setUser(next);
    },
    [queryClient]
  );

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const startDemo = useCallback(async () => {
    const { token, user: demo } = await api<{ token: string; user: User }>("/auth/demo", { method: "POST", body: { timezone: localTimeZone() } });
    signIn(token, demo);
  }, [signIn]);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    let cancelled = false;
    api<{ user: User }>("/auth/me")
      .then(({ user: me }) => !cancelled && setUser(me))
      .catch((e) => {
        // Only a rejected session signs you out; a network blip or busy server shouldn't
        if (e instanceof ApiError && e.status === 401) localStorage.removeItem(TOKEN_KEY);
        else toast.error("Couldn't reach Panelday. Refresh to try again.");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const expired = () => {
      signOut();
      toast.error("Your session ended. Please sign in again.");
    };
    window.addEventListener("pd:auth-expired", expired);
    return () => window.removeEventListener("pd:auth-expired", expired);
  }, [signOut]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, setUser, startDemo }), [user, loading, signIn, signOut, startDemo]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
