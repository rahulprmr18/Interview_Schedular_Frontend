export const API_URL = (import.meta.env.VITE_API_URL || "https://panelday-api.vercel.app").replace(/\/+$/, "");
export const TOKEN_KEY = "pd-token";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

/** Small typed fetch wrapper: JSON in, JSON out, readable errors, auth header when signed in */
export async function api<T>(path: string, { method = "GET", body, query }: { method?: string; body?: unknown; query?: Query } = {}): Promise<T> {
  const url = new URL(`${API_URL}/api${path}`);
  Object.entries(query ?? {}).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && url.searchParams.set(k, String(v)));

  const token = localStorage.getItem(TOKEN_KEY);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("pd:auth-expired"));
    throw new ApiError(res.status, (data as { message?: string })?.message || "Something went wrong", data);
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
