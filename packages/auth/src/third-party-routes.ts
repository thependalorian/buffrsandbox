// Routes a third party calls with its own credential (OAuth client authentication or a customer's access token), not a platform
// session. The gateway lets exactly these through without a session. Each service authenticates the caller itself, and its own
// `openRoutes` list must agree with this one (see docs/API.md section 8).

const ROUTES: Record<string, string[]> = {
  ob: ["GET /.well-known/*", "GET /jwks.json", "POST /par", "GET /authorize", "POST /token", "POST /revoke", "GET /userinfo", "GET /register/*", "PUT /register/*", "DELETE /register/*"],
  ais: ["GET /accounts", "GET /accounts/*"],
  pis: ["POST /quotes", "GET /quotes/*", "POST /payments", "GET /payments/*", "GET /beneficiaries"],
  cof: ["POST /confirmations"],
  cop: ["POST /verifications"],
};

/** True when `METHOD /path` under the gateway prefix is a third-party route. The query string is ignored. Introspection, registration and consent approval are never listed: they need a platform session or a service token. */
export function isThirdPartyRoute(prefix: string, method: string, path: string): boolean {
  const clean = "/" + path.split("?")[0].replace(/^\/+/, "");
  return (ROUTES[prefix] ?? []).some((r) => {
    const [m, p] = r.split(" ");
    if (m !== method.toUpperCase()) return false;
    return p.endsWith("*") ? clean.startsWith(p.slice(0, -1)) : clean === p;
  });
}
