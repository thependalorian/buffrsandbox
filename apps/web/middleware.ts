import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, newNonce } from "./lib/csp";

function originOf(raw: string | undefined): string | null {
  try {
    return raw ? new URL(raw).origin : null;
  } catch {
    return null;
  }
}

const API_ORIGIN = originOf(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000");
const FRAME_ORIGINS = (process.env.NEXT_PUBLIC_WORKSPACE_FRAME_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);
const DEVELOPMENT = process.env.NODE_ENV !== "production";

/**
 * Sets a per-request nonce and the Content-Security-Policy that carries it. The policy goes on the request too, which is how Next finds the
 * nonce and stamps it on its inline scripts; the console renders dynamically for this reason (gap G-080, accepted by the owner 2026-11-10).
 */
export function middleware(request: NextRequest) {
  const nonce = newNonce();
  const csp = buildCsp({ nonce, development: DEVELOPMENT, apiOrigin: API_ORIGIN, frameOrigins: FRAME_ORIGINS });
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|brand/|favicon.ico).*)", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] }],
};
