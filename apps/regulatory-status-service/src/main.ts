import { startService } from '@buffrsandbox/service-kit';
import { serviceFetch } from '@buffrsandbox/auth';

import { Controller, Get, Post, Body, Param, Headers, Query, Module, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Sandbox-only simulated TPP/fintech regulatory-status check. NOT a live
 * registry lookup, NOT a Konsentus (or any third-party) integration -- purely
 * a configurable test fixture so fintechs can prove they handle both
 * AUTHORISED and non-AUTHORISED outcomes before approaching a live regulator.
 * Owns: regulatory_status_fixtures, regulatory_status_fixture_status_log,
 * regulatory_status_checks (0050). Called by oidc-service before
 * consent issuance and pis-service before payment initiation.
 */
const SERVICE_NAME = 'regulatory-status-service';
const UPSTREAM_REGULATORS = process.env.UPSTREAM_REGULATORS || 'http://127.0.0.1:3003';
/** Valid statuses come from the tpp_regulatory_status domain (Wiebe: fixed lists are configuration). */
async function validStatuses(): Promise<string[]> {
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = 'tpp_regulatory_status' AND active = true ORDER BY sort_order`);
  return rows.map((r) => r.code as string);
}

/** One value of the regulatory_status_policy domain. */
async function policyValue<T>(code: string, fallback: T): Promise<T> {
  const { rows } = await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'regulatory_status_policy' AND code = $1 AND active = true`, [code]);
  return rows[0]?.v === undefined || rows[0]?.v === null ? fallback : (rows[0].v as T);
}

/**
 * Setting or keeping AUTHORISED is a supervisor's act: a named user in an organisation of a configured type, or a platform
 * service call (the demo client seed). A provider can never authorise itself.
 */
async function mayAuthorise(org: string, headers: Record<string, string | undefined>): Promise<boolean> {
  if (headers['x-auth-trust-mode'] === 'service') return true;
  if (!headers['x-user-id']) return false;
  const allowed = await policyValue<string[]>('ORG_TYPES_THAT_MAY_AUTHORISE', ['REGULATOR', 'PLATFORM_OPERATOR']);
  const { rows } = await getPool().query(`SELECT org_type FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [org]);
  return rows.length > 0 && allowed.includes(rows[0].org_type);
}
const DEFAULT_SIMULATION_HINT =
  'This is a sandbox simulation. Real status must be checked via BoN/NAMFISA/CRAN production registers post-exit.';

type FixtureRow = {
  id: string;
  status: string;
  regulators: Array<Record<string, unknown>>;
  permissions: string[];
  valid_until: string | null;
  simulation_hint: string;
  metadata: Record<string, unknown>;
};

async function hydrateRegulatorsFromMou(mouId: string): Promise<Array<Record<string, unknown>>> {
  try {
    const r = await serviceFetch(`${UPSTREAM_REGULATORS}/mous/${mouId}`);
    if (!r.ok) return [];
    const data = (await r.json()) as { regulator_a_code?: string; regulator_b_code?: string };
    const out: Array<Record<string, unknown>> = [];
    if (data.regulator_a_code) out.push({ code: data.regulator_a_code, role: 'primary', mou_id: mouId });
    if (data.regulator_b_code) out.push({ code: data.regulator_b_code, role: 'secondary', mou_id: mouId });
    return out;
  } catch {
    return [];
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3040 };
  }

  @Get('checks/:tpp_ref')
  async check(
    @Param('tpp_ref') tppRef: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-simulate-regulatory-status') simulateHeader?: string,
    @Query('requested_by_service') requestedByService?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();

    const statuses = await validStatuses();
    if (simulateHeader && !statuses.includes(simulateHeader)) {
      return { error: 'invalid_simulated_status', valid: statuses };
    }

    const { rows } = await pool.query(
      `SELECT id, status, regulators, permissions, valid_until, simulation_hint, metadata
       FROM regulatory_status_fixtures
       WHERE org_id = $1 AND tpp_ref = $2 AND deleted_at IS NULL`,
      [org, tppRef],
    );
    const fixture: FixtureRow | null = rows[0] || null;

    // An unknown provider gets the configured default (NOT_REGISTERED), so the gate is closed unless a supervisor opened it.
    // The simulate header may only downgrade a status so a firm can test refusals; it can never grant AUTHORISED.
    const unknownDefault = await policyValue<string>('DEFAULT_FOR_UNKNOWN_PROVIDER', 'NOT_REGISTERED');
    const baseStatus = fixture?.status || unknownDefault;
    const overrideIgnored = simulateHeader === 'AUTHORISED' && baseStatus !== 'AUTHORISED';
    const status = simulateHeader && !overrideIgnored ? simulateHeader : baseStatus;
    let regulators = fixture?.regulators || [];
    const permissions = fixture?.permissions || [];
    const validUntil = fixture?.valid_until || null;
    const simulationHint = fixture?.simulation_hint || DEFAULT_SIMULATION_HINT;

    if (regulators.length === 0) {
      const mouId = fixture?.metadata?.mou_id as string | undefined;
      regulators = mouId ? await hydrateRegulatorsFromMou(mouId) : [];
      if (regulators.length === 0) {
        regulators = [{ code: 'BON', name: 'Bank of Namibia', role: 'primary' }];
      }
    }

    const responseSnapshot = {
      tpp_ref: tppRef,
      status,
      regulators,
      permissions,
      valid_until: validUntil,
      simulation_hint: simulationHint,
      ...(overrideIgnored ? { override_ignored: 'AUTHORISED can only be set by a supervisor on the fixture' } : {}),
    };

    await pool.query(
      `INSERT INTO regulatory_status_checks
         (id, org_id, tpp_ref, requested_by_service, status_returned, overridden_via_header, response_snapshot)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        randomUUID(),
        org,
        tppRef,
        requestedByService || null,
        status,
        Boolean(simulateHeader),
        JSON.stringify(responseSnapshot),
      ],
    );

    return responseSnapshot;
  }

  @Get('fixtures/:tpp_ref')
  async getFixture(@Param('tpp_ref') tppRef: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, tpp_ref, status, regulators, permissions, valid_until, simulation_hint, metadata, created_at, updated_at
       FROM regulatory_status_fixtures
       WHERE org_id = $1 AND tpp_ref = $2 AND deleted_at IS NULL`,
      [org, tppRef],
    );
    if (rows.length === 0) return { error: 'fixture_not_found' };
    return rows[0];
  }

  @Post('fixtures')
  async upsertFixture(
    @Body()
    body: {
      tpp_ref: string;
      status?: string;
      regulators?: Array<Record<string, unknown>>;
      permissions?: string[];
      valid_until?: string;
      simulation_hint?: string;
      metadata?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Record<string, string | undefined> = {},
  ) {
    if (!body?.tpp_ref) return { error: 'tpp_ref_required' };
    const status = body.status || 'NOT_REGISTERED';
    const statuses = await validStatuses();
    if (!statuses.includes(status)) {
      return { error: 'invalid_status', valid: statuses };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (status === 'AUTHORISED' && !(await mayAuthorise(org, headers))) {
      throw new ForbiddenException('authorising_a_provider_requires_a_supervisor');
    }
    const pool = getPool();

    const existing = await pool.query(
      `SELECT id, status FROM regulatory_status_fixtures
       WHERE org_id = $1 AND tpp_ref = $2 AND deleted_at IS NULL`,
      [org, body.tpp_ref],
    );

    let fixtureId: string;
    let oldStatus: string | null = null;
    if (existing.rowCount && existing.rowCount > 0) {
      fixtureId = existing.rows[0].id;
      oldStatus = existing.rows[0].status;
      await pool.query(
        `UPDATE regulatory_status_fixtures
         SET status = $1, regulators = $2, permissions = $3, valid_until = $4,
             simulation_hint = $5, metadata = $6, updated_at = now()
         WHERE id = $7 AND org_id = $8`,
        [
          status,
          JSON.stringify(body.regulators || []),
          JSON.stringify(body.permissions || []),
          body.valid_until || null,
          body.simulation_hint || DEFAULT_SIMULATION_HINT,
          JSON.stringify(body.metadata || {}),
          fixtureId, org],
      );
    } else {
      fixtureId = randomUUID();
      await pool.query(
        `INSERT INTO regulatory_status_fixtures
           (id, org_id, tpp_ref, status, regulators, permissions, valid_until, simulation_hint, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          fixtureId,
          org,
          body.tpp_ref,
          status,
          JSON.stringify(body.regulators || []),
          JSON.stringify(body.permissions || []),
          body.valid_until || null,
          body.simulation_hint || DEFAULT_SIMULATION_HINT,
          JSON.stringify(body.metadata || {}),
        ],
      );
    }

    if (oldStatus !== status) {
      await pool.query(
        `INSERT INTO regulatory_status_fixture_status_log
           (status_log_id, org_id, fixture_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [randomUUID(), org, fixtureId, oldStatus, status, 'fixture_upsert', userId || null],
      );
    }

    return { id: fixtureId, tpp_ref: body.tpp_ref, status };
  }

  @Get('checks')
  async listChecks(@Headers('x-org-id') orgId?: string, @Query('tpp_ref') tppRef?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = tppRef
      ? await getPool().query(
          `SELECT id, tpp_ref, requested_by_service, status_returned, overridden_via_header, checked_at
           FROM regulatory_status_checks
           WHERE org_id = $1 AND tpp_ref = $2 ORDER BY checked_at DESC LIMIT 100`,
          [org, tppRef],
        )
      : await getPool().query(
          `SELECT id, tpp_ref, requested_by_service, status_returned, overridden_via_header, checked_at
           FROM regulatory_status_checks
           WHERE org_id = $1 ORDER BY checked_at DESC LIMIT 100`,
          [org],
        );
    return { checks: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'regulatory-status-service', port: 3040 }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
