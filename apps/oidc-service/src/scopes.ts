import { BANKING_SCOPES } from './config';

/** The part of a requested scope list that is a banking permission (openid is an identity scope with no consent behind it). */
export const bankingOnly = (scopes: string[]) => scopes.filter((s) => BANKING_SCOPES.includes(s));
