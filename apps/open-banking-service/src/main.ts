import { corsOptions, enforceBootGuard, serviceAuthHeaders, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  Query,
  Module,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { randomUUID, randomBytes, scryptSync, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Owns: oauth_clients, consent_records rows of type OPEN_BANKING (merged by 0108), oauth_* (PAR/codes/tokens).
 * Unbundled 2026-08-28: AIS / PIS / CoF live in ais-service, pis-service,
 * ais-service / pis-service / cof-service / cop-service — those call GET /introspect
 * here instead of reading oauth tables.
 * See docs/service-boundaries.md.
 */
const KNOWN_INSTITUTIONS = ['FNB', 'SB', 'BW', 'NED', 'NAMPOST'];
const SCOPE_AIS = 'banking:accounts.basic.read';
const SCOPE_COF = 'banking:payments.read';
const SCOPE_PIS = 'banking:payments.write';
const SCOPE_COP = 'banking:payee.verify';
const DEFAULT_SCOPE = SCOPE_AIS;
const ALL_SANDBOX_SCOPES = `${SCOPE_AIS} ${SCOPE_COF} ${SCOPE_PIS} ${SCOPE_COP}`;
const SERVICE_NAME = 'open-banking-service';
const UPSTREAM_REGULATORY_STATUS =
  process.env.UPSTREAM_REGULATORY_STATUS || 'http://127.0.0.1:3040';
const UPSTREAM_ESIGNATURES = process.env.UPSTREAM_ESIGNATURES || 'http://127.0.0.1:3043';
const UPSTREAM_CERTIFICATES = process.env.UPSTREAM_CERTIFICATES || 'http://127.0.0.1:3042';
const UPSTREAM_DIGITAL_ID = process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047';
/** When true, POST /consents/:id/authorize requires DigiNam ADVANCED/RECOGNISED evidence. */
const DIGINAM_EVIDENCE_REQUIRED = process.env.DIGINAM_EVIDENCE_REQUIRED === '1';
/** When true, POST /register requires a VERIFIED id_verification_id. */
const DIGITAL_ID_REQUIRED = process.env.DIGITAL_ID_REQUIRED === '1';

async function checkRegulatoryStatus(
  tppRef: string,
  orgId: string,
  simulateHeader?: string,
): Promise<{ status: string; [key: string]: unknown }> {
  const headers: Record<string, string> = {};
  if (simulateHeader) headers['x-simulate-regulatory-status'] = simulateHeader;
  const r = await serviceFetch(
    `${UPSTREAM_REGULATORY_STATUS}/checks/${tppRef}?requested_by_service=${SERVICE_NAME}`,
    { headers },
  );
  return (await r.json()) as { status: string };
}

async function logRegulatoryStatusCheck(
  orgId: string,
  tppRef: string,
  result: Record<string, unknown>,
  denied: boolean,
  simulated: boolean,
) {
  await recordAuditEvent({ orgId, eventType: 'REGULATORY_STATUS_CHECK', resourceType: 'oauth_client', resourceId: tppRef, payload: { ...result, denied, simulated_via_header: simulated } });
}


function hashSecret(secret: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function base64urlSha256(input: string): string {
  return createHash('sha256').update(input).digest('base64url');
}

function isAllowedRedirectUri(uri: string, registered: string[]): boolean {
  if (registered.includes(uri)) return true;
  try {
    const u = new URL(uri);
    const isLocal = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    return isLocal && u.protocol === 'http:';
  } catch {
    return false;
  }
}

async function seedDemoClient() {
  const pool = getPool();
  await pool.query(
    `INSERT INTO oauth_clients
       (id, org_id, client_id, client_secret_hash, tpp_name, redirect_uris, scope, status)
     VALUES ($1, $2, 'sandbox_client_demo', $3, 'Sandbox Demo Client', $4, $5, 'ACTIVE')
     ON CONFLICT (client_id) DO NOTHING`,
    [
      randomUUID(),
      PLATFORM_OPERATOR_ORG_ID,
      hashSecret('sandbox_secret_demo_123'),
      JSON.stringify([
        'http://localhost:3000/callback',
        'http://127.0.0.1:3000/callback',
        'http://localhost:3100/tpp',
      ]),
      ALL_SANDBOX_SCOPES,
    ],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: 3004,
      role: 'consent_oauth',
      siblings: ['ais-service', 'pis-service', 'cof-service', 'cop-service'],
      institutions: KNOWN_INSTITUTIONS,
    };
  }

  @Get('telemetry')
  async telemetry(@Headers('x-org-id') orgId?: string, @Query('limit') limitParam?: string) {
    const pool = getPool();
    const limit = Math.min(Number(limitParam) || 50, 200);
    const { rows } = await pool.query(
      `SELECT method, path, status_code, duration_ms, created_at
       FROM api_request_traces WHERE org_id = $1 AND service = $2
       ORDER BY created_at DESC LIMIT $3`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, SERVICE_NAME, limit],
    );
    return { service: SERVICE_NAME, traces: rows };
  }

  /** Token introspect for ais/pis/cof — HTTP boundary, not shared SQL. */
  @Get('introspect')
  async introspect(@Headers('authorization') auth?: string) {
    if (!auth || !auth.startsWith('Bearer ')) {
      return { active: false, error: 'unauthorized' };
    }
    const accessToken = auth.slice('Bearer '.length);
    if (!accessToken || accessToken === 'demo') {
      return {
        active: false,
        error: 'invalid_token',
        detail: 'Use access_token from POST /ob/token',
      };
    }
    const pool = getPool();
    const tokenRow = await pool.query(
      `SELECT t.consent_id, t.scope, t.oauth_client_id, t.expires_at, c.institution_code, c.org_id, c.status AS consent_status
       FROM oauth_access_tokens t
       JOIN consent_records c ON c.id = t.consent_id
       WHERE t.access_token = $1 AND t.revoked_at IS NULL AND t.expires_at > now()`,
      [accessToken],
    );
    if (tokenRow.rowCount === 0) {
      return { active: false, error: 'invalid_token' };
    }
    const row = tokenRow.rows[0];
    if (row.consent_status !== 'AUTHORIZED') {
      return { active: false, error: 'consent_not_authorized', consent_status: row.consent_status };
    }
    return {
      active: true,
      consent_id: row.consent_id,
      scope: row.scope,
      institution_code: row.institution_code,
      org_id: row.org_id,
      oauth_client_id: row.oauth_client_id,
      expires_at: row.expires_at,
    };
  }

  @Post('register')
  async register(
    @Body()
    body: {
      tpp_name: string;
      redirect_uris: string[];
      scope?: string;
      id_verification_id?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    let digitalIdCheck: Record<string, unknown> | null = null;
    if (DIGITAL_ID_REQUIRED || body.id_verification_id) {
      if (!body.id_verification_id) {
        return {
          error: 'id_verification_id_required',
          note: 'TPP register requires a VERIFIED digital-id verification when DIGITAL_ID_REQUIRED=1',
        };
      }
      try {
        const r = await serviceFetch(`${UPSTREAM_DIGITAL_ID}/verifications/${body.id_verification_id}/check`, {
          headers: { 'x-org-id': org, 'x-requester-ref': 'tpp-register' },
        });
        const data = (await r.json()) as { status?: string; error?: string };
        if (!r.ok || data.error) {
          return { error: 'digital_id_verification_not_found', id_verification_id: body.id_verification_id };
        }
        if (data.status !== 'VERIFIED') {
          return { error: 'digital_id_not_verified', status: data.status, id_verification_id: body.id_verification_id };
        }
        digitalIdCheck = data;
      } catch (e: unknown) {
        return {
          error: 'digital_id_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const pool = getPool();
    const clientId = `tpp_${randomUUID().slice(0, 8)}`;
    const clientSecret = randomUUID();
    await pool.query(
      `INSERT INTO oauth_clients (id, org_id, client_id, client_secret_hash, tpp_name, redirect_uris, scope, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')`,
      [
        randomUUID(),
        org,
        clientId,
        hashSecret(clientSecret),
        body.tpp_name,
        JSON.stringify(body.redirect_uris || []),
        body.scope || ALL_SANDBOX_SCOPES,
      ],
    );
    return {
      client_id: clientId,
      client_secret: clientSecret,
      status: 'PENDING',
      pkce_required: true,
      scope: body.scope || ALL_SANDBOX_SCOPES,
      digital_id_check: digitalIdCheck,
      id_verification_id: body.id_verification_id || null,
    };
  }

  @Post('par')
  async par(
    @Body()
    body: {
      client_id: string;
      redirect_uri: string;
      code_challenge: string;
      code_challenge_method?: string;
      scope?: string;
      state?: string;
    },
  ) {
    const pool = getPool();
    const client = await pool.query(
      `SELECT id, redirect_uris, status FROM oauth_clients WHERE client_id = $1 AND deleted_at IS NULL`,
      [body.client_id],
    );
    if (client.rowCount === 0) {
      return { error: 'invalid_client' };
    }
    const registeredUris: string[] = client.rows[0].redirect_uris || [];
    if (!isAllowedRedirectUri(body.redirect_uri, registeredUris)) {
      return { error: 'invalid_redirect_uri' };
    }
    const requestUri = `urn:buffrsandbox:par:${randomUUID()}`;
    await pool.query(
      `INSERT INTO oauth_pushed_authorization_requests
         (id, org_id, oauth_client_id, request_uri, code_challenge, code_challenge_method, redirect_uri, scope, state, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now() + interval '60 seconds')`,
      [
        randomUUID(),
        PLATFORM_OPERATOR_ORG_ID,
        client.rows[0].id,
        requestUri,
        body.code_challenge,
        body.code_challenge_method || 'S256',
        body.redirect_uri,
        body.scope || ALL_SANDBOX_SCOPES,
        body.state || null,
      ],
    );
    return { request_uri: requestUri, expires_in: 60, code_challenge_method: 'S256' };
  }

  @Get('authorize')
  async authorize(
    @Query('request_uri') requestUri: string,
    @Query('institution_code') institutionCode: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-simulate-regulatory-status') simulateHeader?: string,
  ) {
    if (!KNOWN_INSTITUTIONS.includes(institutionCode)) {
      return { error: 'invalid_institution_code', known_institutions: KNOWN_INSTITUTIONS };
    }
    const pool = getPool();
    const par = await pool.query(
      `SELECT id, org_id, oauth_client_id, code_challenge, code_challenge_method, redirect_uri, scope, state
       FROM oauth_pushed_authorization_requests
       WHERE request_uri = $1 AND consumed_at IS NULL AND expires_at > now()`,
      [requestUri],
    );
    if (par.rowCount === 0) {
      return { error: 'invalid_or_expired_request_uri' };
    }
    const row = par.rows[0];
    await pool.query(`UPDATE oauth_pushed_authorization_requests SET consumed_at = now() WHERE id = $1 AND org_id = $2`, [
      row.id,
      row.org_id,
    ]);

    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    let regStatus: Record<string, unknown>;
    try {
      regStatus = await checkRegulatoryStatus(row.oauth_client_id, org, simulateHeader);
    } catch {
      regStatus = { status: 'NOT_REGISTERED', simulation_hint: 'regulatory-status-service unavailable' };
    }
    if (regStatus.status !== 'AUTHORISED') {
      await logRegulatoryStatusCheck(org, row.oauth_client_id, regStatus, true, Boolean(simulateHeader));
      throw new HttpException(
        { error: 'TPP_NOT_AUTHORISED', status: regStatus.status, tpp_ref: row.oauth_client_id },
        HttpStatus.FORBIDDEN,
      );
    }
    await logRegulatoryStatusCheck(org, row.oauth_client_id, regStatus, false, Boolean(simulateHeader));

    const consentId = randomUUID();
    await pool.query(
      `INSERT INTO consent_records
         (id, org_id, consent_type_code, oauth_client_id, institution_code, scopes, status, metadata, requested_at)
       VALUES ($1, $2, 'OPEN_BANKING', $3, $4, $5, 'AWAITING_AUTHORIZATION', $6, now())`,
      [
        consentId,
        PLATFORM_OPERATOR_ORG_ID,
        row.oauth_client_id,
        institutionCode,
        JSON.stringify((row.scope || DEFAULT_SCOPE).split(/\s+/).filter(Boolean)),
        JSON.stringify({
          code_challenge: row.code_challenge,
          code_challenge_method: row.code_challenge_method,
          redirect_uri: row.redirect_uri,
          state: row.state,
        }),
      ],
    );
    return { consent_id: consentId, status: 'AWAITING_AUTHORIZATION', institution_code: institutionCode };
  }

  @Post('consents/:id/authorize')
  async authorizeConsent(
    @Param('id') id: string,
    @Body()
    body?: {
      electronic_signature_id?: string;
      certificate_serial?: string;
    },
  ) {
    const pool = getPool();
    const consent = await pool.query(
      `SELECT id, oauth_client_id, institution_code, metadata, status, scopes FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'OPEN_BANKING'`,
      [id, PLATFORM_OPERATOR_ORG_ID],
    );
    if (consent.rowCount === 0) {
      return { error: 'consent_not_found' };
    }
    if (consent.rows[0].status !== 'AWAITING_AUTHORIZATION') {
      return { error: 'consent_not_awaiting_authorization', status: consent.rows[0].status };
    }

    let diginamEvidence: Record<string, unknown> | null = null;
    if (DIGINAM_EVIDENCE_REQUIRED || body?.electronic_signature_id || body?.certificate_serial) {
      if (!body?.electronic_signature_id && !body?.certificate_serial) {
        throw new HttpException(
          {
            error: 'diginam_evidence_required',
            note: 'High-assurance OB authorize requires electronic_signature_id or certificate_serial',
          },
          HttpStatus.FORBIDDEN,
        );
      }
      // DigiNam rules live on owning services (unbundle) — evidence-check endpoints.
      try {
        if (body.electronic_signature_id) {
          const r = await serviceFetch(
            `${UPSTREAM_ESIGNATURES}/signatures/${body.electronic_signature_id}/evidence-check`,
            {
              headers: {
                'x-org-id': PLATFORM_OPERATOR_ORG_ID,
                'x-requester-ref': 'open-banking-authorize',
              },
            },
          );
          const data = (await r.json()) as {
            ok?: boolean;
            evidence?: Record<string, unknown>;
            error?: string;
            [k: string]: unknown;
          };
          if (!r.ok || data.ok === false || data.error) {
            throw new HttpException(data.error ? data : { error: 'diginam_signature_not_found' }, HttpStatus.FORBIDDEN);
          }
          diginamEvidence = data.evidence || { electronic_signature_id: body.electronic_signature_id };
        } else if (body.certificate_serial) {
          const r = await serviceFetch(
            `${UPSTREAM_CERTIFICATES}/certificates/${body.certificate_serial}/evidence-check`,
            {
              headers: {
                'x-org-id': PLATFORM_OPERATOR_ORG_ID,
                'x-requester-ref': 'open-banking-authorize',
              },
            },
          );
          const data = (await r.json()) as {
            ok?: boolean;
            evidence?: Record<string, unknown>;
            error?: string;
            [k: string]: unknown;
          };
          if (!r.ok || data.ok === false || data.error) {
            throw new HttpException(data.error ? data : { error: 'diginam_certificate_not_found' }, HttpStatus.FORBIDDEN);
          }
          diginamEvidence = data.evidence || { certificate_serial: body.certificate_serial };
        }
      } catch (e: unknown) {
        if (e instanceof HttpException) throw e;
        throw new HttpException(
          {
            error: 'diginam_upstream_unavailable',
            detail: e instanceof Error ? e.message : String(e),
          },
          HttpStatus.BAD_GATEWAY,
        );
      }
    }

    const prevMeta =
      consent.rows[0].metadata && typeof consent.rows[0].metadata === 'object'
        ? (consent.rows[0].metadata as Record<string, unknown>)
        : {};
    const nextMeta = diginamEvidence ? { ...prevMeta, diginam_evidence: diginamEvidence } : prevMeta;

    await pool.query(
      `UPDATE consent_records
       SET status = 'AUTHORIZED', authorized_at = now(), updated_at = now(), metadata = $2
       WHERE id = $1 AND org_id = $3`,
      [id, JSON.stringify(nextMeta), PLATFORM_OPERATOR_ORG_ID],
    );
    await pool.query(
      `INSERT INTO consent_status_log (status_log_id, org_id, consent_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'AWAITING_AUTHORIZATION', 'AUTHORIZED', 'sandbox_authorize')`,
      [randomUUID(), PLATFORM_OPERATOR_ORG_ID, id],
    );

    const meta = nextMeta;
    const code = randomUUID();
    await pool.query(
      `INSERT INTO oauth_authorization_codes
         (id, org_id, oauth_client_id, consent_id, code, code_challenge, code_challenge_method, redirect_uri, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now() + interval '5 minutes')`,
      [
        randomUUID(),
        PLATFORM_OPERATOR_ORG_ID,
        consent.rows[0].oauth_client_id,
        id,
        code,
        meta.code_challenge,
        meta.code_challenge_method || 'S256',
        meta.redirect_uri,
      ],
    );
    return {
      consent_id: id,
      status: 'AUTHORIZED',
      institution_code: consent.rows[0].institution_code,
      scopes: consent.rows[0].scopes,
      code,
      redirect_uri: meta.redirect_uri,
      state: meta.state || null,
      diginam_evidence: diginamEvidence,
    };
  }

  @Post('token')
  async token(
    @Body() body: { grant_type: string; code: string; code_verifier: string; redirect_uri?: string },
  ) {
    if (body.grant_type !== 'authorization_code') {
      return { error: 'unsupported_grant_type' };
    }
    const pool = getPool();
    const codeRow = await pool.query(
      `SELECT id, org_id, oauth_client_id, consent_id, code_challenge, code_challenge_method, redirect_uri
       FROM oauth_authorization_codes
       WHERE code = $1 AND consumed_at IS NULL AND expires_at > now()`,
      [body.code],
    );
    if (codeRow.rowCount === 0) {
      return { error: 'invalid_grant' };
    }
    const row = codeRow.rows[0];
    const computedChallenge = base64urlSha256(body.code_verifier || '');
    if (computedChallenge !== row.code_challenge) {
      return { error: 'invalid_grant', detail: 'pkce_verification_failed' };
    }
    await pool.query(`UPDATE oauth_authorization_codes SET consumed_at = now() WHERE id = $1 AND org_id = $2`, [row.id, row.org_id]);

    const consent = await pool.query(`SELECT scopes FROM consent_records WHERE id = $1 AND org_id = $2`, [
      row.consent_id,
      row.org_id,
    ]);
    const scopesRaw = consent.rows[0]?.scopes;
    const scopes: string[] = Array.isArray(scopesRaw)
      ? scopesRaw
      : typeof scopesRaw === 'string'
        ? JSON.parse(scopesRaw)
        : [DEFAULT_SCOPE];
    const accessToken = randomBytes(32).toString('base64url');
    await pool.query(
      `INSERT INTO oauth_access_tokens (id, org_id, oauth_client_id, consent_id, access_token, scope, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, now() + interval '1 hour')`,
      [
        randomUUID(),
        PLATFORM_OPERATOR_ORG_ID,
        row.oauth_client_id,
        row.consent_id,
        accessToken,
        scopes.join(' '),
      ],
    );
    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
      scope: scopes.join(' '),
      consent_id: row.consent_id,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  await seedDemoClient();
  enforceBootGuard('open-banking-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3004, '0.0.0.0');
  console.log('open-banking-service listening on 3004 (consent/oauth only)');
}
bootstrap();
