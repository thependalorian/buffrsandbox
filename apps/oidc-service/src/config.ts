import { PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { SCOPE_AIS, SCOPE_COF, SCOPE_COP, SCOPE_PAYMENT_STATUS, SCOPE_PIS } from '@buffrsandbox/open-banking-core';

export const SERVICE_NAME = 'oidc-service';
/** The issuer identifier: the address clients reach this service at through the gateway. Discovery, ID tokens and assertions are bound to it. */
export const ISSUER = (process.env.OIDC_ISSUER || 'http://127.0.0.1:3004').replace(/\/$/, '');
export const ORG = PLATFORM_OPERATOR_ORG_ID;
/** The public gateway address participants reach every service at. The issuer sits under the gateway's `ob` prefix. */
export const GATEWAY_BASE = (process.env.SANDBOX_GATEWAY_URL || ISSUER.replace(/\/ob$/, '')).replace(/\/$/, '');

export const UPSTREAM = {
  consent: process.env.UPSTREAM_CONSENTS || 'http://127.0.0.1:3048',
  regulatoryStatus: process.env.UPSTREAM_REGULATORY_STATUS || 'http://127.0.0.1:3040',
  keys: process.env.UPSTREAM_KEYS || 'http://127.0.0.1:3050',
  digitalId: process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047',
  esignatures: process.env.UPSTREAM_ESIGNATURES || 'http://127.0.0.1:3043',
  certificates: process.env.UPSTREAM_CERTIFICATES || 'http://127.0.0.1:3042',
};

export const KNOWN_INSTITUTIONS = ['FNB', 'SB', 'BW', 'NED', 'NAMPOST'];
/** Every scope that has a consent behind it: the three the standards define, then the two sandbox extensions. */
export const BANKING_SCOPES = [SCOPE_AIS, SCOPE_PIS, SCOPE_PAYMENT_STATUS, SCOPE_COF, SCOPE_COP];
export const SUPPORTED_SCOPES = ['openid', ...BANKING_SCOPES];
export const ALL_SANDBOX_SCOPES = BANKING_SCOPES.join(' ');

/** 15 minutes, as FAPI asks. */
export const ACCESS_TOKEN_TTL_S = 15 * 60;
export const REFRESH_TOKEN_TTL_S = 7 * 24 * 60 * 60;
export const AUTH_CODE_TTL_S = 5 * 60;
export const PAR_TTL_S = 60;

/** When true, POST /register requires a VERIFIED id_verification_id. */
export const DIGITAL_ID_REQUIRED = process.env.DIGITAL_ID_REQUIRED === '1';
/** When true, consent approval needs DigiNam ADVANCED/RECOGNISED evidence. */
export const DIGINAM_EVIDENCE_REQUIRED = process.env.DIGINAM_EVIDENCE_REQUIRED === '1';
/** The mutual TLS terminator sets x-client-cert; trust it only when this instance sits behind one that strips the header from callers. */
export const TRUST_CLIENT_CERT_HEADER = process.env.OIDC_TRUST_CLIENT_CERT_HEADER === '1';
