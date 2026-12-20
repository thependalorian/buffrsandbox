import { serviceFetch } from '@buffrsandbox/auth';

/**
 * Scopes. The first three are the ones the Namibian Open Banking Standards define (section 9.5.2): read accounts, initiate a payment,
 * read the status of a payment. The standards define no confirmation of funds and no confirmation of payee, so those two are sandbox
 * extensions under their own `sandbox:` prefix and never reuse a standard name.
 */
export const SCOPE_AIS = 'banking:accounts.basic.read';
/** Scope that allows initiating a payment. */
export const SCOPE_PIS = 'banking:payments.write';
/** Scope that allows reading the status of a payment. */
export const SCOPE_PAYMENT_STATUS = 'banking:payments.read';
/** Sandbox extension scope for confirmation of funds. */
export const SCOPE_COF = 'sandbox:funds.confirm';
/** Sandbox extension scope for confirmation of payee. */
export const SCOPE_COP = 'sandbox:payee.verify';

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

/** True when a space-separated scope string contains the required scope. */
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
