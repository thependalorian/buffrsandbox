import { createLogger } from '@buffrsandbox/telemetry';
import { apiKeyPrefixes, corsOptions, isThirdPartyRoute, enforceBootGuard, headerTrustAllowed, hardenEdgeService, presentedApiKey, RateLimiter, rateLimitMiddleware, policiesFromEnv, verifyApiKey } from '@buffrsandbox/auth';
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import {
  Controller,
  Get,
  All,
  Req,
  Res,
  Module,
  Param,
} from "@nestjs/common";
import type { Request, Response } from "express";

const PREFIX_MAP: Record<string, { env: string; fallback: string }> = {
  identity: { env: "UPSTREAM_IDENTITY", fallback: "http://127.0.0.1:3001" },
  institutions: {
    env: "UPSTREAM_INSTITUTIONS",
    fallback: "http://127.0.0.1:3002",
  },
  regulators: { env: "UPSTREAM_REGULATORS", fallback: "http://127.0.0.1:3003" },
  ob: { env: "UPSTREAM_OIDC", fallback: "http://127.0.0.1:3004" },
  ais: { env: "UPSTREAM_AIS", fallback: "http://127.0.0.1:3022" },
  pis: { env: "UPSTREAM_PIS", fallback: "http://127.0.0.1:3023" },
  cof: { env: "UPSTREAM_COF", fallback: "http://127.0.0.1:3024" },
  cop: { env: "UPSTREAM_COP", fallback: "http://127.0.0.1:3025" },
  namclear: { env: "UPSTREAM_NAMCLEAR", fallback: "http://127.0.0.1:3026" },
  niss: { env: "UPSTREAM_NISS", fallback: "http://127.0.0.1:3027" },
  keys: { env: "UPSTREAM_KEYS", fallback: "http://127.0.0.1:3050" },
  nprs: { env: "UPSTREAM_NPRS", fallback: "http://127.0.0.1:3052" },
  nsa: { env: "UPSTREAM_NSA", fallback: "http://127.0.0.1:3053" },
  "proof-of-life": { env: "UPSTREAM_PROOF_OF_LIFE", fallback: "http://127.0.0.1:3054" },
  "sadc-rtgs": { env: "UPSTREAM_SADC_RTGS", fallback: "http://127.0.0.1:3028" },
  ips: { env: "UPSTREAM_IPS", fallback: "http://127.0.0.1:3029" },
  ledger: { env: "UPSTREAM_LEDGER", fallback: "http://127.0.0.1:3030" },
  risk: { env: "UPSTREAM_RISK", fallback: "http://127.0.0.1:3031" },
  dispute: { env: "UPSTREAM_DISPUTE", fallback: "http://127.0.0.1:3032" },
  policy: { env: "UPSTREAM_POLICY", fallback: "http://127.0.0.1:3033" },
  card: { env: "UPSTREAM_CARD", fallback: "http://127.0.0.1:3034" },
  emoney: { env: "UPSTREAM_EMONEY", fallback: "http://127.0.0.1:3035" },
  channel: { env: "UPSTREAM_CHANNEL", fallback: "http://127.0.0.1:3036" },
  "nps-roadmap": {
    env: "UPSTREAM_NPS_ROADMAP",
    fallback: "http://127.0.0.1:3037",
  },
  economics: {
    env: "UPSTREAM_ECONOMICS",
    fallback: "http://127.0.0.1:3038",
  },
  bank: { env: "UPSTREAM_BANK", fallback: "http://127.0.0.1:3005" },
  lifecycle: { env: "UPSTREAM_LIFECYCLE", fallback: "http://127.0.0.1:3006" },
  observation: {
    env: "UPSTREAM_OBSERVATION",
    fallback: "http://127.0.0.1:3007",
  },
  synthetic: { env: "UPSTREAM_SYNTHETIC", fallback: "http://127.0.0.1:3008" },
  marketplace: {
    env: "UPSTREAM_MARKETPLACE",
    fallback: "http://127.0.0.1:3009",
  },
  workspaces: { env: "UPSTREAM_WORKSPACES", fallback: "http://127.0.0.1:3010" },
  audit: { env: "UPSTREAM_AUDIT", fallback: "http://127.0.0.1:3012" },
  notifications: {
    env: "UPSTREAM_NOTIFICATIONS",
    fallback: "http://127.0.0.1:3013",
  },
  namqr: { env: "UPSTREAM_NAMQR", fallback: "http://127.0.0.1:3014" },
  dlt: { env: "UPSTREAM_DLT", fallback: "http://127.0.0.1:3016" },
  ml: { env: "UPSTREAM_ML", fallback: "http://127.0.0.1:3017" },
  tokenisation: { env: "UPSTREAM_TOKENISATION", fallback: "http://127.0.0.1:3039" },
  "buffr-reglens": {
    env: "UPSTREAM_BUFFR_REGLENS",
    fallback: "http://127.0.0.1:3021",
  },
  "regulatory-status": {
    env: "UPSTREAM_REGULATORY_STATUS",
    fallback: "http://127.0.0.1:3040",
  },
  pki: { env: "UPSTREAM_PKI", fallback: "http://127.0.0.1:3041" },
  certificates: {
    env: "UPSTREAM_CERTIFICATES",
    fallback: "http://127.0.0.1:3042",
  },
  esignatures: {
    env: "UPSTREAM_ESIGNATURES",
    fallback: "http://127.0.0.1:3043",
  },
  atm: { env: "UPSTREAM_ATM", fallback: "http://127.0.0.1:3044" },
  infrastructure: {
    env: "UPSTREAM_INFRASTRUCTURE",
    fallback: "http://127.0.0.1:3045",
  },
  tax: { env: "UPSTREAM_TAX", fallback: "http://127.0.0.1:3055" },
  "virtual-assets": { env: "UPSTREAM_VIRTUAL_ASSETS", fallback: "http://127.0.0.1:3063" },
  "compliance-tasks": { env: "UPSTREAM_COMPLIANCE_TASKS", fallback: "http://127.0.0.1:3065" },
  "regulatory-reporting": { env: "UPSTREAM_REGULATORY_REPORTING", fallback: "http://127.0.0.1:3064" },
  customs: { env: "UPSTREAM_CUSTOMS", fallback: "http://127.0.0.1:3056" },
  "e-invoicing": { env: "UPSTREAM_E_INVOICING", fallback: "http://127.0.0.1:3057" },
  "framework-register": { env: "UPSTREAM_FRAMEWORK_REGISTER", fallback: "http://127.0.0.1:3058" },
  reconciliation: { env: "UPSTREAM_RECONCILIATION", fallback: "http://127.0.0.1:3059" },
  bipa: { env: "UPSTREAM_BIPA", fallback: "http://127.0.0.1:3060" },
  health: { env: "UPSTREAM_HEALTH", fallback: "http://127.0.0.1:3062" },
  "health-providers": { env: "UPSTREAM_HEALTH_PROVIDERS", fallback: "http://127.0.0.1:3066" },
  "postal-network": { env: "UPSTREAM_POSTAL_NETWORK", fallback: "http://127.0.0.1:3067" },
  "commerce": { env: "UPSTREAM_COMMERCE", fallback: "http://127.0.0.1:3068" },
  "logistics": { env: "UPSTREAM_LOGISTICS", fallback: "http://127.0.0.1:3069" },
  "licensing": { env: "UPSTREAM_LICENSING", fallback: "http://127.0.0.1:3070" },
  governance: { env: "UPSTREAM_GOVERNANCE", fallback: "http://127.0.0.1:3061" },
  "digital-id": {
    env: "UPSTREAM_DIGITAL_ID",
    fallback: "http://127.0.0.1:3047",
  },
  consents: {
    env: "UPSTREAM_CONSENTS",
    fallback: "http://127.0.0.1:3048",
  },
  "financial-intelligence": {
    env: "UPSTREAM_FINANCIAL_INTELLIGENCE",
    fallback: "http://127.0.0.1:3049",
  },
};

const UPSTREAM_IDENTITY =
  process.env.UPSTREAM_IDENTITY || "http://127.0.0.1:3001";

type SessionBind = {
  userId: string;
  orgId: string | null;
  role: string | null;
  mfaVerifiedAt: string | null;
};

/**
 * Verify bearer session and bind org from memberships.
 * When x-org-id is present and listed in memberships, use it; else first membership.
 * Client x-org-id is ignored when it is not a membership (closes header spoof gap).
 * SANDBOX_ALLOW_HEADER_TRUST=true allows unauthenticated header trust for local curl.
 */
async function verifiedSession(
  auth: string | undefined,
  clientOrgId: string,
): Promise<SessionBind | null> {
  if (!auth || !auth.startsWith("Bearer ")) return null;
  try {
    const r = await fetch(`${UPSTREAM_IDENTITY}/sessions/verify`, {
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: auth },
    });
    if (!r.ok) return null;
    const data = (await r.json()) as {
      error?: string;
      user_id?: string;
      role?: string;
      mfa_verified_at?: string | null;
      memberships?: Array<{ org_id: string }>;
    };
    if (data.error || !data.user_id) return null;
    const memberships = data.memberships || [];
    let orgId: string | null = null;
    if (clientOrgId && memberships.some((m) => m.org_id === clientOrgId)) {
      orgId = clientOrgId;
    } else if (memberships.length > 0) {
      orgId = memberships[0].org_id;
    }
    return {
      userId: data.user_id,
      orgId,
      role: data.role || null,
      mfaVerifiedAt: data.mfa_verified_at ?? null,
    };
  } catch {
    return null;
  }
}

async function proxy(
  prefix: string,
  rest: string,
  req: Request,
  res: Response,
) {
  const cfg = PREFIX_MAP[prefix];
  if (!cfg) {
    return res.status(404).json({ error: "no_route", prefix });
  }
  const base = process.env[cfg.env] || cfg.fallback;
  const qs = req.url?.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
  const targetPath = rest ? `/${rest}` : "/";
  const url = `${base}${targetPath}${qs}`;
  const authHeader = String(req.headers["authorization"] || "");
  const clientOrg = String(req.headers["x-org-id"] || "");
  const allowHeaderTrust = headerTrustAllowed();
  const session =
    prefix === "identity" ? null : await verifiedSession(authHeader, clientOrg);
  // A participant's application authenticates with an API key. Only listed prefixes accept one, and never identity.
  const keyPresented = !session && !authHeader.startsWith("Bearer ") ? presentedApiKey(req.headers) : "";
  let keyOrg = "";
  let keyId = "";
  if (keyPresented) {
    if (prefix === "identity" || !apiKeyPrefixes(process.env.GATEWAY_API_KEY_PREFIXES).includes(prefix)) {
      return res.status(403).json({ error: "api_key_not_accepted", detail: "this route needs a signed-in session", prefix });
    }
    const principal = await verifyApiKey({
      apiKey: keyPresented,
      workspaceId: String(req.headers["x-workspace-id"] || "") || undefined,
      upstreamIdentity: UPSTREAM_IDENTITY,
    });
    if ("error" in principal) {
      return res.status(principal.error === "api_key_verification_unavailable" ? 503 : 401).json({ error: "unauthorized", detail: principal.error });
    }
    keyOrg = principal.orgId;
    keyId = principal.apiKeyId;
  }
  // A third party calls the OAuth and resource routes with its own credential. No session binds an organisation: the service authenticates it.
  const thirdParty = !session && !keyId && isThirdPartyRoute(prefix, req.method || "GET", rest);
  const boundOrg =
    session?.orgId ||
    keyOrg ||
    (allowHeaderTrust ? clientOrg : "") ||
    "";
  const boundUser =
    session?.userId ||
    (keyId ? "" : allowHeaderTrust ? String(req.headers["x-user-id"] || "") : "");
  const trustMode = session
    ? "session"
    : keyId
      ? "api_key"
      : allowHeaderTrust && (clientOrg || boundUser)
      ? "header"
      : allowHeaderTrust
        ? "operator_fallback"
        : "none";
  if (!allowHeaderTrust && prefix !== "identity" && !session && !keyId && !thirdParty) {
    return res.status(401).json({
      error: "unauthorized",
      detail: "bearer_session_required",
    });
  }
  try {
    const r = await fetch(url, {
      method: req.method,
      headers: {
        "content-type": "application/json",
        "x-org-id": boundOrg,
        "x-user-id": boundUser,
        "x-auth-trust-mode": trustMode,
        authorization: authHeader,
        ...(thirdParty
          ? {
              ...(req.headers["idempotency-key"] ? { "idempotency-key": String(req.headers["idempotency-key"]) } : {}),
              ...(req.headers["x-connection-mode"] ? { "x-connection-mode": String(req.headers["x-connection-mode"]) } : {}),
            }
          : {}),
        ...(keyId ? { "x-api-key": keyPresented, "x-api-key-id": keyId } : {}),
        ...(keyId && req.headers["x-workspace-id"] ? { "x-workspace-id": String(req.headers["x-workspace-id"]) } : {}),
        "x-request-id": String(req.headers["x-request-id"] || ""),
        ...(session?.role ? { "x-member-role": session.role } : {}),
        ...(session?.mfaVerifiedAt ? { "x-mfa-verified-at": session.mfaVerifiedAt } : {}),
        ...(req.headers["x-fault-scenario"]
          ? { "x-fault-scenario": String(req.headers["x-fault-scenario"]) }
          : {}),
        ...(req.headers["x-simulate-regulatory-status"]
          ? {
              "x-simulate-regulatory-status": String(
                req.headers["x-simulate-regulatory-status"],
              ),
            }
          : {}),
      },
      body: ["GET", "HEAD"].includes(req.method || "")
        ? undefined
        : JSON.stringify(req.body ?? {}),
      // An upstream that hangs must not hold the caller open forever.
      signal: AbortSignal.timeout(Number(process.env.GATEWAY_UPSTREAM_TIMEOUT_MS ?? 30_000)),
    });
    const text = await r.text();
    res.status(r.status).type("json").send(text || "{}");
  } catch (e: unknown) {
    const detail = e instanceof Error ? e.message : String(e);
    res.status(502).json({ error: "upstream_unavailable", detail });
  }
}

@Controller()
class AppController {
  @Get("health")
  health() {
    return { status: "ok", service: "gateway", port: 3000 };
  }

  @Get()
  root() {
    return {
      product: "buffr sandbox",
      gateway: true,
      routes: Object.keys(PREFIX_MAP),
    };
  }

  @All(":prefix")
  async proxyRoot(
    @Param("prefix") prefix: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return proxy(prefix, "", req, res);
  }

  @All(":prefix/*splat")
  async proxyRest(
    @Param("prefix") prefix: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const rest = req.path.replace(new RegExp(`^/${prefix}/?`), "");
    return proxy(prefix, rest, req, res);
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('api-gateway');

async function bootstrap() {
  enforceBootGuard('gateway');
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log"],
  });
  hardenEdgeService(app);
  // Behind a proxy, count hops so the limiter keys on the real client address, not the proxy's.
  const hops = Number(process.env.GATEWAY_TRUST_PROXY_HOPS ?? 0);
  if (hops > 0) (app.getHttpAdapter().getInstance() as { set: (k: string, v: unknown) => void }).set("trust proxy", hops);
  app.enableCors(corsOptions());
  app.use(rateLimitMiddleware(new RateLimiter(policiesFromEnv(process.env.GATEWAY_RATE_POLICIES))));
  await app.listen(Number(process.env.PORT ?? 3000), "0.0.0.0");
  logger.info('listening', { port: Number(process.env.PORT ?? 3000) });
}
bootstrap();
