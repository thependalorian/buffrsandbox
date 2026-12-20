import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { forwardedClientHeader, gatewayBase, isConsoleRequest, sessionCookieName, sessionCookieOptions } from "../../../lib/session-server";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 15_000;

async function identity(path: string, init: RequestInit) {
  return fetch(`${gatewayBase()}/identity${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
}

/** Who is signed in: the identity service's own view of the session, or 401 and a cleared cookie. */
export async function GET(req: Request) {
  const jar = await cookies();
  const name = sessionCookieName(req);
  const token = jar.get(name)?.value;
  if (!token) return NextResponse.json({ error: "no_session" }, { status: 401 });
  try {
    const r = await identity("/me", { headers: { authorization: `Bearer ${token}` } });
    const data = await r.json().catch(() => null);
    if (r.ok && data && !("error" in data)) return NextResponse.json(data);
    const res = NextResponse.json({ error: "session_ended" }, { status: 401 });
    res.cookies.set(name, "", { ...sessionCookieOptions(null, req), maxAge: 0 });
    return res;
  } catch {
    return NextResponse.json({ error: "gateway_unavailable" }, { status: 502 });
  }
}

/** Sign in. The token goes into an httpOnly cookie. The response carries only what the screen needs. */
export async function POST(req: Request) {
  if (!isConsoleRequest(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  try {
    const r = await identity("/sessions", {
      method: "POST",
      headers: { "content-type": "application/json", ...forwardedClientHeader(req) },
      body: JSON.stringify({ email: body.email, password: body.password }),
    });
    const data = (await r.json().catch(() => null)) as
      | { token?: string; user_id?: string; role?: string; expires_at?: string; mfa_required?: boolean; mfa_enrolled?: boolean; error?: string }
      | null;
    if (!r.ok || !data?.token) {
      return NextResponse.json({ error: data?.error ?? "sign_in_failed" }, { status: r.status === 401 ? 401 : r.ok ? 502 : r.status });
    }
    const res = NextResponse.json({
      user_id: data.user_id,
      role: data.role,
      expires_at: data.expires_at,
      mfa_required: Boolean(data.mfa_required),
      mfa_enrolled: Boolean(data.mfa_enrolled),
    });
    res.cookies.set(sessionCookieName(req), data.token, sessionCookieOptions(data.expires_at ?? null, req));
    return res;
  } catch {
    return NextResponse.json({ error: "gateway_unavailable" }, { status: 502 });
  }
}

/** Sign out: revoke the session upstream, then clear the cookie even if the upstream call fails. */
export async function DELETE(req: Request) {
  if (!isConsoleRequest(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const jar = await cookies();
  const name = sessionCookieName(req);
  const token = jar.get(name)?.value;
  if (token) {
    await identity("/sessions/revoke", { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(() => null);
  }
  const res = NextResponse.json({ revoked: true });
  res.cookies.set(name, "", { ...sessionCookieOptions(null, req), maxAge: 0 });
  return res;
}
