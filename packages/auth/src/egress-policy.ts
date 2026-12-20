import { createHmac, timingSafeEqual } from "node:crypto";

// Egress allow-list rules for workspace traffic. Deny by default. Patterns come from configuration rows.

/** A pattern is an exact host, or *.suffix for any subdomain of suffix, with an optional :port. */
export function hostAllowed(host: string, port: number, patterns: string[]): boolean {
  const h = host.trim().toLowerCase().replace(/\.$/, "");
  if (!h) return false;
  return patterns.some((raw) => {
    const [pat, patPort] = raw.trim().toLowerCase().split(/:(?=\d+$)/);
    if (patPort && Number(patPort) !== port) return false;
    if (pat.startsWith("*.")) return h.endsWith(pat.slice(1)) && h.length > pat.length - 1;
    return h === pat;
  });
}

/** Splits the target of a CONNECT request or an absolute-URI request into host and port. */
export function parseTarget(target: string, defaultPort: number): { host: string; port: number } | null {
  try {
    if (/^[a-z]+:\/\//i.test(target)) {
      const u = new URL(target);
      return { host: u.hostname, port: u.port ? Number(u.port) : u.protocol === "https:" ? 443 : 80 };
    }
    const m = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(target);
    return m ? { host: m[1].replace(/^\[|\]$/g, ""), port: m[2] ? Number(m[2]) : defaultPort } : null;
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Per-workspace secret derived from WORKSPACE_SECRET_KEY: one value per purpose, nothing stored, the same after a restart. */
export function workspaceSecret(key: string, workspaceId: string, orgId: string, purpose: "egress" | "ide" | "terminal" | "notebook"): string {
  return createHmac("sha256", key).update(`${purpose}:${orgId}:${workspaceId}`).digest("hex");
}

/** Proxy user name for one workspace: workspace id and org id. The password is the egress secret. */
export function proxyUser(workspaceId: string, orgId: string): string {
  return `${workspaceId}.${orgId}`;
}

/**
 * The workspace and org behind a Basic Proxy-Authorization header, or null. The password must be the
 * egress secret for that pair, so one workspace cannot claim another workspace's identity. No key, no identity.
 */
export function proxyIdentity(header: string | undefined, key: string | undefined): { workspaceId: string; orgId: string } | null {
  if (!key || !header || !header.toLowerCase().startsWith("basic ")) return null;
  const decoded = Buffer.from(header.slice(6), "base64").toString();
  const sep = decoded.indexOf(":");
  if (sep < 0) return null;
  const [workspaceId, orgId, extra] = decoded.slice(0, sep).split(".");
  if (extra !== undefined || !UUID.test(workspaceId ?? "") || !UUID.test(orgId ?? "")) return null;
  const given = Buffer.from(decoded.slice(sep + 1));
  const want = Buffer.from(workspaceSecret(key, workspaceId, orgId, "egress"));
  return given.length === want.length && timingSafeEqual(given, want) ? { workspaceId, orgId } : null;
}
