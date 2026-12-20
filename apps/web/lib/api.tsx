"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  copy,
  PERSONA_DEFAULTS,
  type PersonaId,
} from "./copy";

/**
 * Two modes. Session mode is the default: a person signs in, the token stays in an httpOnly cookie set by the
 * console's own server routes, and every call goes through `/api/gateway`. Demo mode (build flag
 * NEXT_PUBLIC_DEMO_PERSONAS=true) keeps the old persona headers for a local synthetic demonstration only.
 */
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_PERSONAS === "true";
const CONSOLE_HEADER = { "x-console-request": "1" };
const STEP_UP_ERROR = "mfa_step_up_required";
const NO_MEMBERSHIPS: Membership[] = [];

type Membership = { org_id: string; member_role: string; org_name?: string; org_type?: string };
export type AuthState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "unavailable" }
  | { status: "mfa"; userId: string; role: string; enrolled: boolean }
  | { status: "ready"; userId: string; role: string; memberships: Membership[] };

export type MfaEnrolment = { secret: string; otpauthUri: string };

type StepUp = {
  open: boolean;
  verify: (code: string) => Promise<string | null>;
  cancel: () => void;
};

type ApiContextValue = {
  mode: "session" | "demo";
  persona: PersonaId;
  setPersona: (p: PersonaId) => void;
  orgId: string;
  userId: string;
  role: string;
  apiBase: string;
  fetchApi: (path: string, init?: RequestInit) => Promise<ApiResult>;
  sessionExpired: boolean;
  resetDemoSession: () => void;
  auth: AuthState;
  memberships: Membership[];
  setActiveOrgId: (id: string) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  enrollMfa: () => Promise<MfaEnrolment | string>;
  verifyMfa: (code: string) => Promise<string | null>;
  stepUp: StepUp;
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

const ROLE_TO_PERSONA: Record<string, PersonaId> = {
  INNOVATOR_USER: "INNOVATOR",
  HOST_OPS: "HOST",
  REGULATOR: "REGULATOR",
  VENDOR: "VENDOR",
  PLATFORM_ADMIN: "OPERATOR",
};

/** An unknown role gets the narrowest navigation. The services enforce access whatever the menu shows. */
export function personaForRole(role: string): PersonaId {
  return ROLE_TO_PERSONA[role] ?? "INNOVATOR";
}

/**
 * Backend services return {error: "snake_case_code"} (see docs/ARCHITECTURE.md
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

function errorCode(data: unknown): string | null {
  return data && typeof data === "object" && "error" in data ? String((data as { error?: unknown }).error || "") : null;
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

export function ApiProvider({ children }: { children: ReactNode }) {
  const [persona, setPersona] = useState<PersonaId>("INNOVATOR");
  const [sessionExpired, setSessionExpired] = useState(false);
  const resetDemoSession = useCallback(() => setSessionExpired(false), []);
  const [auth, setAuth] = useState<AuthState>(DEMO_MODE ? { status: "ready", userId: "", role: "", memberships: [] } : { status: "loading" });
  const [activeOrgId, setActiveOrgId] = useState("");
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const stepUpWaiters = useRef<Array<(ok: boolean) => void>>([]);

  const apiBase = DEMO_MODE
    ? process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:3000"
    : "/api/gateway";

  const refreshAuth = useCallback(async () => {
    if (DEMO_MODE) return;
    try {
      const res = await fetch("/api/session", { cache: "no-store" });
      if (res.status === 401) {
        setAuth({ status: "anonymous" });
        return;
      }
      if (!res.ok) {
        setAuth({ status: "unavailable" });
        return;
      }
      const me = (await res.json()) as {
        user_id: string;
        role: string;
        memberships?: Membership[];
        org_id?: string | null;
        mfa?: { required?: boolean; enrolled?: boolean; verified_at?: string | null };
      };
      if (me.mfa?.required && !me.mfa.verified_at) {
        setAuth({ status: "mfa", userId: me.user_id, role: me.role, enrolled: Boolean(me.mfa.enrolled) });
        return;
      }
      const memberships = me.memberships ?? [];
      setActiveOrgId((cur) => (memberships.some((m) => m.org_id === cur) ? cur : me.org_id ?? memberships[0]?.org_id ?? ""));
      setAuth({ status: "ready", userId: me.user_id, role: me.role, memberships });
      setSessionExpired(false);
    } catch {
      setAuth({ status: "unavailable" });
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const signedIn = auth.status === "ready" || auth.status === "mfa";
  const sessionRole = signedIn ? auth.role : "";
  const sessionUser = signedIn ? auth.userId : "";
  const memberships = auth.status === "ready" ? auth.memberships : NO_MEMBERSHIPS;
  const effectivePersona: PersonaId = DEMO_MODE ? persona : personaForRole(sessionRole);
  const defaults = PERSONA_DEFAULTS[persona];
  const orgId = DEMO_MODE ? defaults.orgId : activeOrgId;
  const userId = DEMO_MODE ? defaults.userId : sessionUser;
  const role = DEMO_MODE ? defaults.role : sessionRole;

  // One Idempotency-Key per distinct POST, kept until the request succeeds so a retry replays the first answer and never repeats the action.
  const pendingKeys = useRef(new Map<string, string>());

  const requestStepUp = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        stepUpWaiters.current.push(resolve);
        setStepUpOpen(true);
      }),
    [],
  );
  const settleStepUp = useCallback((ok: boolean) => {
    const waiters = stepUpWaiters.current;
    stepUpWaiters.current = [];
    setStepUpOpen(false);
    waiters.forEach((w) => w(ok));
  }, []);

  const fetchApi = useCallback(
    async (path: string, init?: RequestInit): Promise<ApiResult> => {
      const url = `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;
      const sig = (init?.method || "GET").toUpperCase() === "POST" ? `${path}|${String(init?.body ?? "")}` : null;
      if (sig && !pendingKeys.current.has(sig)) pendingKeys.current.set(sig, crypto.randomUUID());
      const identityHeaders: Record<string, string> = DEMO_MODE
        ? { "x-org-id": defaults.orgId, "x-user-id": defaults.userId, "x-member-role": defaults.role }
        : { ...CONSOLE_HEADER, ...(orgId ? { "x-org-id": orgId } : {}) };
      const send = async (): Promise<ApiResult> => {
        try {
          const res = await fetch(url, {
            ...init,
            headers: {
              "content-type": "application/json",
              ...identityHeaders,
              ...(sig ? { "idempotency-key": pendingKeys.current.get(sig) as string } : {}),
              ...(init?.headers || {}),
            },
            cache: "no-store",
          });
          const data = await readJson(res);
          if (res.status === 401) {
            setSessionExpired(true);
            if (!DEMO_MODE) setAuth({ status: "anonymous" });
          }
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
            error: copy.gatewayDown,
          };
        }
      };
      const first = await send();
      // A sensitive action needs a fresh MFA code. Ask once, then retry with the same idempotency key so nothing runs twice.
      if (!DEMO_MODE && first.status === 403 && errorCode(first.data) === STEP_UP_ERROR) {
        if (await requestStepUp()) return send();
      }
      return first;
    },
    [apiBase, defaults.orgId, defaults.userId, defaults.role, orgId, requestStepUp],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        const res = await fetch("/api/session", {
          method: "POST",
          headers: { "content-type": "application/json", ...CONSOLE_HEADER },
          body: JSON.stringify({ email, password }),
        });
        const data = await readJson(res);
        if (!res.ok) return errorCode(data) ?? "sign_in_failed";
        await refreshAuth();
        return null;
      } catch {
        return "gateway_unavailable";
      }
    },
    [refreshAuth],
  );

  const signOut = useCallback(async () => {
    await fetch("/api/session", { method: "DELETE", headers: CONSOLE_HEADER }).catch(() => null);
    pendingKeys.current.clear();
    setActiveOrgId("");
    setAuth({ status: "anonymous" });
  }, []);

  const enrollMfa = useCallback(async (): Promise<MfaEnrolment | string> => {
    const r = await fetchApi("/identity/mfa/enroll", { method: "POST", body: "{}" });
    if (!r.ok) return errorCode(r.data) ?? "mfa_enrol_failed";
    const d = r.data as { secret: string; otpauth_uri: string };
    return { secret: d.secret, otpauthUri: d.otpauth_uri };
  }, [fetchApi]);

  const verifyMfaCode = useCallback(async (code: string): Promise<string | null> => {
    try {
      const res = await fetch(`${apiBase}/identity/mfa/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", ...CONSOLE_HEADER },
        body: JSON.stringify({ code }),
        cache: "no-store",
      });
      const data = await readJson(res);
      return res.ok ? null : errorCode(data) ?? "invalid_code";
    } catch {
      return "gateway_unavailable";
    }
  }, [apiBase]);

  const verifyMfa = useCallback(
    async (code: string): Promise<string | null> => {
      const err = await verifyMfaCode(code);
      if (!err) await refreshAuth();
      return err;
    },
    [verifyMfaCode, refreshAuth],
  );

  const stepUp = useMemo<StepUp>(
    () => ({
      open: stepUpOpen,
      verify: async (code: string) => {
        const err = await verifyMfaCode(code);
        if (!err) settleStepUp(true);
        return err;
      },
      cancel: () => settleStepUp(false),
    }),
    [stepUpOpen, verifyMfaCode, settleStepUp],
  );

  const value = useMemo<ApiContextValue>(
    () => ({
      mode: DEMO_MODE ? "demo" : "session",
      persona: effectivePersona,
      setPersona: DEMO_MODE ? setPersona : () => undefined,
      orgId,
      userId,
      role,
      apiBase,
      fetchApi,
      sessionExpired,
      resetDemoSession,
      auth,
      memberships,
      setActiveOrgId,
      signIn,
      signOut,
      enrollMfa,
      verifyMfa,
      stepUp,
    }),
    [effectivePersona, orgId, userId, role, apiBase, fetchApi, sessionExpired, resetDemoSession, auth, memberships, signIn, signOut, enrollMfa, verifyMfa, stepUp],
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error("useApi requires ApiProvider");
  return ctx;
}
