import { HttpException } from '@nestjs/common';

/** RFC 6749 section 5.2 error body with the status the RFC prescribes. */
export function oauthError(status: number, error: string, description?: string, extra: Record<string, unknown> = {}): HttpException {
  return new HttpException({ error, ...(description ? { error_description: description } : {}), ...extra }, status);
}

export const invalidRequest = (d?: string) => oauthError(400, 'invalid_request', d);
export const invalidGrant = (d?: string) => oauthError(400, 'invalid_grant', d);
export const invalidClient = (d?: string) => oauthError(401, 'invalid_client', d);
export const invalidScope = (d?: string) => oauthError(400, 'invalid_scope', d);
export const unsupportedGrant = (d?: string) => oauthError(400, 'unsupported_grant_type', d);
export const invalidToken = (d?: string) => oauthError(401, 'invalid_token', d);
