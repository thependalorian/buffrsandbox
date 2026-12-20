import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  FORWARDED_HEADERS,
  gatewayBase,
  forwardedClientHeader,
  isConsoleRequest,
  safeGatewaySegments,
  sessionCookieName,
} from "../../../../lib/session-server";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 30_000;

async function forward(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  if (!safeGatewaySegments(path)) return NextResponse.json({ error: "bad_path" }, { status: 400 });
  const method = req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !isConsoleRequest(req)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const token = (await cookies()).get(sessionCookieName(req))?.value;
  if (!token) return NextResponse.json({ error: "no_session" }, { status: 401 });

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  headers.set("authorization", `Bearer ${token}`);
  for (const [k, v] of Object.entries(forwardedClientHeader(req))) headers.set(k, v);
  const search = new URL(req.url).search;
  try {
    const upstream = await fetch(`${gatewayBase()}/${path.join("/")}${search}`, {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : await req.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const out = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control", "x-request-id"]) {
      const v = upstream.headers.get(name);
      if (v) out.set(name, v);
    }
    return new NextResponse(await upstream.arrayBuffer(), { status: upstream.status, headers: out });
  } catch {
    return NextResponse.json({ error: "upstream_unavailable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE, forward as HEAD };
