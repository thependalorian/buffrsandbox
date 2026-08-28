"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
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
};

export type ApiResult = {
  ok: boolean;
  status: number;
  data: unknown;
  error?: string;
};

const ApiContext = createContext<ApiContextValue | null>(null);

export function ApiProvider({ children }: { children: ReactNode }) {
  const [persona, setPersona] = useState<PersonaId>("FINTECH");
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const defaults = PERSONA_DEFAULTS[persona];

  const fetchApi = useCallback(
    async (path: string, init?: RequestInit): Promise<ApiResult> => {
      const url = `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;
      try {
        const res = await fetch(url, {
          ...init,
          headers: {
            "content-type": "application/json",
            "x-org-id": defaults.orgId,
            "x-user-id": defaults.userId,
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
        return {
          ok: res.ok,
          status: res.status,
          data,
          error: res.ok ? undefined : `HTTP ${res.status}`,
        };
      } catch (e) {
        return {
          ok: false,
          status: 0,
          data: null,
          error: e instanceof Error ? e.message : String(e),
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
    }),
    [persona, defaults, apiBase, fetchApi],
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error("useApi requires ApiProvider");
  return ctx;
}
