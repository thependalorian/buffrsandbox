import { serviceFetch } from '@buffrsandbox/auth';

/** The scopes of the open banking resource servers. oidc-service issues them; ais, pis, cof and cop require them. */
export const SCOPE_AIS = 'banking:accounts.basic.read';
export const SCOPE_COF = 'banking:payments.read';
export const SCOPE_PIS = 'banking:payments.write';
export const SCOPE_COP = 'banking:payee.verify';

/** What oidc-service answers to GET /introspect for a customer's access token. */
export type TokenCtx = {
  active: boolean;
  consent_id?: string;
  scope?: string;
  institution_code?: string;
  org_id?: string;
  oauth_client_id?: string;
  client_id?: string;
  sub?: string | null;
  cnf?: { 'x5t#S256': string };
  error?: string;
};

export const hasScope = (scope: string | undefined, required: string): boolean => (scope || '').split(/\s+/).includes(required);

/**
 * Asks the authorization server whether a bearer token is live. The platform's service token is added by serviceFetch; the customer's
 * token travels in Authorization. A certificate-bound token also needs the client certificate the caller presented (x-client-cert,
 * set by the TLS terminator), so it is forwarded when present.
 */
export async function introspectToken(upstream: string, authorization?: string, clientCert?: string): Promise<TokenCtx> {
  if (!authorization) return { active: false, error: 'unauthorized' };
  try {
    const r = await serviceFetch(`${upstream}/introspect`, {
      headers: { authorization, ...(clientCert ? { 'x-client-cert': clientCert } : {}) },
    });
    return (await r.json()) as TokenCtx;
  } catch {
    return { active: false, error: 'introspect_unavailable' };
  }
}
