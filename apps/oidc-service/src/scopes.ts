import { BANKING_SCOPES, SCOPE_AIS, SCOPE_COF, SCOPE_COP, SCOPE_PIS } from './config';

/** What each scope lets a third party do, in plain language. The consent screen shows these; the review-gated translations live in consent-service. */
const DESCRIPTIONS: Record<string, string> = {
  openid: 'Confirm who you are to the app',
  [SCOPE_AIS]: 'See the accounts you hold at this bank, their balances and transactions',
  [SCOPE_COF]: 'Ask whether you have enough money for a payment',
  [SCOPE_PIS]: 'Start payments from your account when you approve them',
  [SCOPE_COP]: 'Check that the name of a person you pay matches their account',
};

export const describeScopes = (scopes: string[]) => scopes.map((scope) => ({ scope, description: DESCRIPTIONS[scope] ?? scope }));
export const bankingOnly = (scopes: string[]) => scopes.filter((s) => BANKING_SCOPES.includes(s));
