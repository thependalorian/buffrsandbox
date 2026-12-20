import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Fetch a document from a URL that a user supplied (a vendor's published OpenAPI document).
 *
 * The platform must not become a way to reach its own network, so the URL is checked before and
 * after every redirect: https only (http only when SANDBOX_ALLOW_INSECURE_VENDOR_URLS is "true", for
 * local development), no credentials in the URL, and every address the name resolves to must be
 * public. Loopback, private, link-local (including the cloud metadata address), carrier-grade NAT,
 * multicast and unspecified ranges are refused. Redirects are followed at most three times. The body
 * is capped at `maxBytes` and the whole call at `timeoutMs`.
 */
export class UnsafeUrlError extends Error {
  constructor(readonly reason: string) {
    super(`unsafe_url: ${reason}`);
    this.name = "UnsafeUrlError";
  }
}

/** True when an IP address is publicly routable. Private, loopback, link-local, carrier-grade NAT, multicast and reserved ranges are not. */
export function isPublicAddress(address: string): boolean {
  const v = isIP(address);
  if (v === 4) {
    const [a, b] = address.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    return true;
  }
  if (v === 6) {
    const a = address.toLowerCase();
    if (a === "::" || a === "::1") return false;
    if (a.startsWith("::ffff:")) return isPublicAddress(a.slice(7));
    if (a.startsWith("fe8") || a.startsWith("fe9") || a.startsWith("fea") || a.startsWith("feb")) return false;
    if (a.startsWith("fc") || a.startsWith("fd") || a.startsWith("ff")) return false;
    return true;
  }
  return false;
}

async function assertSafe(raw: string, env: Record<string, string | undefined>): Promise<URL> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new UnsafeUrlError("not_a_url"); }
  const insecureOk = env.SANDBOX_ALLOW_INSECURE_VENDOR_URLS === "true";
  if (url.protocol !== "https:" && !(insecureOk && url.protocol === "http:")) throw new UnsafeUrlError("https_required");
  if (url.username || url.password) throw new UnsafeUrlError("credentials_in_url");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => { throw new UnsafeUrlError("host_not_resolvable"); })).map((a) => a.address);
  if (addresses.length === 0) throw new UnsafeUrlError("host_not_resolvable");
  if (!insecureOk && !addresses.every(isPublicAddress)) throw new UnsafeUrlError("non_public_address");
  return url;
}

/** GET a URL as text with the SSRF guard: the address must be public (after each redirect, at most three), the response is capped at `maxBytes` and the call times out. */
export async function safeFetchText(
  raw: string,
  opts: { maxBytes?: number; timeoutMs?: number; env?: Record<string, string | undefined> } = {},
): Promise<{ status: number; text: string }> {
  const env = opts.env ?? process.env;
  const maxBytes = opts.maxBytes ?? 2 * 1024 * 1024;
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 10_000);
  let url = await assertSafe(raw, env);
  for (let hop = 0; hop <= 3; hop++) {
    const r = await fetch(url, { redirect: "manual", signal, headers: { accept: "application/json, application/yaml, text/yaml" } });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      if (hop === 3) throw new UnsafeUrlError("too_many_redirects");
      url = await assertSafe(new URL(r.headers.get("location")!, url).toString(), env);
      continue;
    }
    const declared = Number(r.headers.get("content-length") ?? 0);
    if (declared > maxBytes) throw new UnsafeUrlError("response_too_large");
    const reader = r.body?.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) { await reader.cancel(); throw new UnsafeUrlError("response_too_large"); }
      chunks.push(value);
    }
    return { status: r.status, text: Buffer.concat(chunks).toString("utf8") };
  }
  throw new UnsafeUrlError("too_many_redirects");
}
