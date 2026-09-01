import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';

const VALID_TRANSITIONS: Record<string, string[]> = {
  PROVISIONING: ['READY'],
  READY: ['SUSPENDED', 'ABANDONED', 'DESTROYED'],
  SUSPENDED: ['READY', 'DESTROYED'],
  // ABANDONED (idle-timeout auto-expiry, W151) is a terminal, distinct-from-manual
  // status — a case officer resumes it explicitly, same shape as SUSPENDED.
  ABANDONED: ['READY', 'DESTROYED'],
  DESTROYED: [],
};

const UPSTREAM_NOTIFICATIONS = process.env.UPSTREAM_NOTIFICATIONS || 'http://127.0.0.1:3013';

async function notify(orgId: string, template: string, to: string, payload: Record<string, unknown>) {
  try {
    await fetch(`${UPSTREAM_NOTIFICATIONS}/send`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({ channel: 'EMAIL', template, to, payload }),
    });
  } catch {
    // Best-effort — a notification failure must never block the workspace lifecycle action itself.
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'workspace-service', port: 3010 };
  }

  @Get()
  async list(@Headers('x-org-id') orgId?: string, @Query('application_id') applicationId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = applicationId
      ? await pool.query(
          `SELECT id, listing_id, application_id, status, dataset_bundle, endpoint_url, created_at, updated_at
           FROM workspaces
           WHERE org_id = $1 AND application_id = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
          [org, applicationId],
        )
      : await pool.query(
          `SELECT id, listing_id, application_id, status, dataset_bundle, endpoint_url, created_at, updated_at
           FROM workspaces
           WHERE org_id = $1 AND deleted_at IS NULL
           ORDER BY created_at DESC
           LIMIT 100`,
          [org],
        );
    return { workspaces: rows };
  }

  @Post()
  async provision(
    @Body() body: { listing_id?: string; application_id?: string; dataset_bundle?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const datasetBundle = body.dataset_bundle || 'customers-10k';
    const endpointUrl = `http://workspace-service:3010/${id}`;
    await pool.query(
      `INSERT INTO workspaces (id, org_id, listing_id, application_id, status, dataset_bundle, endpoint_url)
       VALUES ($1, $2, $3, $4, 'PROVISIONING', $5, $6)`,
      [id, org, body.listing_id || null, body.application_id || null, datasetBundle, endpointUrl],
    );
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, org_id: org, status: 'PROVISIONING', listing_id: body.listing_id || null, dataset_bundle: datasetBundle, endpoint_url: endpointUrl };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (rows.length === 0) {
      return { error: 'workspace_not_found' };
    }
    return rows[0];
  }

  /** Bumps the idle clock — call this from any endpoint that represents real
   *  activity inside a workspace (B13). Not yet wired to per-request traffic from
   *  every sandbox service; a workspace's own UI/session-keepalive is expected to
   *  call this, same as the pattern deferred in docs/open-questions.md U141. */
  @Post(':id/touch')
  async touch(@Param('id') id: string) {
    const pool = getPool();
    const { rowCount } = await pool.query(
      `UPDATE workspaces SET last_active_at = now(), idle_warned_at = NULL
       WHERE id = $1 AND deleted_at IS NULL AND status = 'READY'`,
      [id],
    );
    if (!rowCount) {
      return { error: 'workspace_not_found_or_not_ready' };
    }
    return { id, touched: true };
  }

  /** R126/T134 — regulator case officer or Buffr platform operator can stop an
   *  active workspace mid-test. Distinct reason from a routine SUSPENDED so the
   *  exit pack can tell an emergency stop apart from a normal pause. */
  @Post(':id/emergency-stop')
  async emergencyStop(
    @Param('id') id: string,
    @Body() body: { reason: string; stopped_by_user_id?: string; stopped_by_role?: string },
  ) {
    if (!body.reason) {
      return { error: 'reason_required' };
    }
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    if (current.rows[0].status !== 'READY') {
      return { error: 'invalid_state', expected: 'READY', current: current.rows[0].status };
    }
    const { org_id: orgId } = current.rows[0];
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'READY', 'SUSPENDED', $4, $5)`,
      [randomUUID(), orgId, id, `emergency_stop:${body.stopped_by_role || 'operator'}:${body.reason}`, body.stopped_by_user_id || null],
    );
    await pool.query(`UPDATE workspaces SET status = 'SUSPENDED', updated_at = now() WHERE id = $1`, [id]);
    return { id, status: 'SUSPENDED', note: 'Emergency stop — audit-logged with actor and role' };
  }

  /** B13/V148/W151 — idle-timeout sweep. Two-phase: warn workspaces crossing 80% of
   *  their idle budget (once), then auto-suspend (ABANDONED, distinct from an
   *  operator-initiated SUSPENDED) the ones that fully expired. Intended to be
   *  invoked periodically by an external scheduler (no in-process cron exists in
   *  this stack) — see docs/open-questions.md M90/M91. */
  @Post('sweep-idle')
  async sweepIdle() {
    const pool = getPool();
    const toWarn = await pool.query(
      `SELECT id, org_id, application_id, idle_timeout_minutes FROM workspaces
       WHERE status = 'READY' AND deleted_at IS NULL AND idle_warned_at IS NULL
         AND now() - last_active_at > (idle_timeout_minutes * 0.8) * interval '1 minute'`,
    );
    for (const w of toWarn.rows) {
      await pool.query(`UPDATE workspaces SET idle_warned_at = now() WHERE id = $1`, [w.id]);
      await notify(w.org_id, 'workspace_idle_warning', w.application_id || w.id, {
        workspace_id: w.id,
        idle_timeout_minutes: w.idle_timeout_minutes,
      });
    }

    const toAbandon = await pool.query(
      `SELECT id, org_id, application_id, idle_timeout_minutes FROM workspaces
       WHERE status = 'READY' AND deleted_at IS NULL
         AND now() - last_active_at > idle_timeout_minutes * interval '1 minute'`,
    );
    for (const w of toAbandon.rows) {
      await pool.query(
        `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, 'READY', 'ABANDONED', 'idle_timeout')`,
        [randomUUID(), w.org_id, w.id],
      );
      await pool.query(`UPDATE workspaces SET status = 'ABANDONED', updated_at = now() WHERE id = $1`, [w.id]);
      await notify(w.org_id, 'workspace_abandoned', w.application_id || w.id, { workspace_id: w.id });
    }

    return { warned: toWarn.rows.length, abandoned: toAbandon.rows.length };
  }

  @Post(':id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    // Data destroyed, not archived, on termination — clear the endpoint so it can't be reused.
    if (body.status === 'DESTROYED') {
      await pool.query(`UPDATE workspaces SET status = $1, endpoint_url = NULL, updated_at = now() WHERE id = $2`, [
        body.status,
        id,
      ]);
    } else {
      await pool.query(`UPDATE workspaces SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    }
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  await app.listen(3010, '0.0.0.0');
  console.log('workspace-service listening on 3010');
}
bootstrap();
