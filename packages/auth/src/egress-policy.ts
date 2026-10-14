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

/** The workspace id from a Basic Proxy-Authorization header (the user name carries it). */
export function workspaceFromProxyAuth(header?: string): string | null {
  if (!header || !header.toLowerCase().startsWith("basic ")) return null;
  const user = Buffer.from(header.slice(6), "base64").toString().split(":")[0];
  return /^[0-9a-f-]{36}$/i.test(user) ? user : null;
}
