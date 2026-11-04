"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  PERSONA_DEFAULTS,
  type PersonaId,
} from "./copy";

type ApiContextValue = {
  persona: PersonaId;
  setPersona: (p: PersonaId) => void;
  orgId: string;
  userId: string;
  role: string;
  apiBase: string;
  fetchApi: (path: string, init?: RequestInit) => Promise<ApiResult>;
  sessionExpired: boolean;
  resetDemoSession: () => void;
};

export type ApiResult = {
  ok: boolean;
  status: number;
  data: unknown;
  error?: string;
};

const ApiContext = createContext<ApiContextValue | null>(null);

const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "That request wasn't valid.",
  401: "Your session isn't authorized for that.",
  403: "You don't have access to do that.",
  404: "That wasn't found.",
  409: "That conflicts with the current state.",
  429: "Too many requests. Try again shortly.",
  500: "The sandbox hit an internal error.",
  502: "A sandbox service is unavailable right now.",
  503: "A sandbox service is temporarily unavailable.",
  504: "A sandbox service timed out.",
};

/**
 * Backend services return {error: "snake_case_code"} (see docs/service-boundaries.md
 * conventions) -- surface that as a readable sentence instead of the raw code or a
 * bare "HTTP 404".
 */
function describeApiError(status: number, data: unknown): string {
  const raw =
    data && typeof data === "object" && "error" in data
      ? String((data as { error?: unknown }).error || "")
      : undefined;
  if (raw) {
    const readable = raw.replace(/_/g, " ").trim();
    return readable.charAt(0).toUpperCase() + readable.slice(1) + ".";
  }
  return HTTP_STATUS_MESSAGES[status] || `Request failed (HTTP ${status}).`;
}

export function ApiProvider({ children }: { children: ReactNode }) {
  const [persona, setPersona] = useState<PersonaId>("INNOVATOR");
  const [sessionExpired, setSessionExpired] = useState(false);
  const resetDemoSession = useCallback(() => setSessionExpired(false), []);
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const defaults = PERSONA_DEFAULTS[persona];
  // One Idempotency-Key per distinct POST, kept until the request succeeds so a retry replays the first answer and never repeats the action.
  const pendingKeys = useRef(new Map<string, string>());

  const fetchApi = useCallback(
    async (path: string, init?: RequestInit): Promise<ApiResult> => {
      const url = `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;
      const sig = (init?.method || "GET").toUpperCase() === "POST" ? `${path}|${String(init?.body ?? "")}` : null;
      if (sig && !pendingKeys.current.has(sig)) pendingKeys.current.set(sig, crypto.randomUUID());
      try {
        const res = await fetch(url, {
          ...init,
          headers: {
            "content-type": "application/json",
            "x-org-id": defaults.orgId,
            "x-user-id": defaults.userId,
            "x-member-role": defaults.role,
            ...(sig ? { "idempotency-key": pendingKeys.current.get(sig) as string } : {}),
            ...(init?.headers || {}),
          },
          cache: "no-store",
        });
        const text = await res.text();
        let data: unknown = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch {
          data = text;
        }
        if (res.status === 401) setSessionExpired(true);
        if (sig && res.ok) pendingKeys.current.delete(sig);
        return {
          ok: res.ok,
          status: res.status,
          data,
          error: res.ok ? undefined : describeApiError(res.status, data),
        };
      } catch {
        return {
          ok: false,
          status: 0,
          data: null,
          error:
            "Can't reach the sandbox gateway. Check your connection and try again.",
        };
      }
    },
    [apiBase, defaults.orgId, defaults.userId],
  );

  const value = useMemo(
    () => ({
      persona,
      setPersona,
      orgId: defaults.orgId,
      userId: defaults.userId,
      role: defaults.role,
      apiBase,
      fetchApi,
      sessionExpired,
      resetDemoSession,
    }),
    [persona, defaults, apiBase, fetchApi, sessionExpired, resetDemoSession],
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error("useApi requires ApiProvider");
  return ctx;
}
