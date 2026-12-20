/** Relative in-app paths only. Blocks open redirects and protocol-relative URLs. */
export function safeReturnPath(candidate: string | null | undefined, fallback: string): string {
  if (!candidate) return fallback;
  const path = candidate.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return fallback;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(path)) return fallback;
  if (path.includes("\\") || path.includes("\n") || path.includes("\r")) return fallback;
  return path;
}
