import { appBaseUrl, corsOptions, enforceBootGuard, isServiceCall, serviceFetch, signAppClaims, DatabaseErrorFilter, TICKET_TTL_SECONDS, WORKSPACE_APPS, type WorkspaceApp } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { renewRunningKeys, resumeThenRenew } from './key-renewal';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, ConflictException, Controller, Get, NotFoundException, Post, Body, Param, Headers, Query, Module, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import Docker from 'dockerode';
import { type WorkspaceRef } from './compute-spec';
import {
  pauseWorkspaceCompute,
  prewarmImages,
  resumeWorkspaceCompute,
  startWorkspaceCompute,
  teardownWorkspaceCompute,
  waitHealthy,
  workspaceRoutes,
  type ComputeConfig,
} from './compute';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService, allowedNext } from '@buffrsandbox/db';
import { createTenantMiddleware, requirePlatformAdmin, metricFromRow, quotaState, wouldExceed, windowStart } from '@buffrsandbox/auth';

// Real per-workspace compute: IDE (+ ttyd), optional JupyterLab sibling, each workspace on its own internal
// Docker network, provisioned via the Docker Engine API (orchestration in ./compute). Apps are reached only
// through workspace-ingress-service. Lifecycle: provision, READY when the editor's healthcheck passes, pause on
// SUSPENDED/ABANDONED/emergency-stop, resume on READY, remove with the network and the workspace key on DESTROYED.
//
// Security note: mounting the Docker socket into this service means a
// compromised or buggy workspace-service can control arbitrary containers on
// the host. Multi-node/K8s-namespace orchestration is tracked in
// docs/DESIGN_SYSTEM.md Section 8.
const COMPUTE_ENABLED = process.env.WORKSPACE_COMPUTE_ENABLED !== '0';
const SECRET_KEY = process.env.WORKSPACE_SECRET_KEY;
const COMPUTE: ComputeConfig = {
  proxyUrl: process.env.EGRESS_PROXY_URL,
  allowOpenEgress: process.env.WORKSPACE_ALLOW_OPEN_EGRESS === '1',
  subnetPool: process.env.WORKSPACE_SUBNET_POOL || '10.213.0.0/16',
  proxyContainer: process.env.EGRESS_PROXY_CONTAINER || undefined,
  ingressContainer: process.env.WORKSPACE_INGRESS_CONTAINER || undefined,
};
/** Where browsers reach workspace apps: one host per app under this base (workspace-ingress-service). */
const APP_BASE_URL = process.env.WORKSPACE_APP_BASE_URL || 'http://ws.localhost:3062';
/** The sandbox API as a workspace container sees it, through the egress proxy. */
const SANDBOX_API_URL = process.env.WORKSPACE_SANDBOX_API_URL || 'http://api-gateway:3000';
const UPSTREAM_IDENTITY = process.env.UPSTREAM_IDENTITY || 'http://127.0.0.1:3001';
const KEY_RENEWAL_MS = Number(process.env.WORKSPACE_KEY_RENEWAL_SECONDS || 3600) * 1000;
const IDLE_SWEEP_MS = Number(process.env.WORKSPACE_IDLE_SWEEP_SECONDS || 60) * 1000;
const wsRef = (workspaceId: string, orgId: string): WorkspaceRef => ({ workspaceId, orgId, key: SECRET_KEY });
/** App URLs stored on the workspace. They never change across suspend and resume: the ingress routes by name. */
const appUrls = (id: string) => ({
  endpoint_url: appBaseUrl(APP_BASE_URL, id, 'ide'),
  terminal_endpoint_url: appBaseUrl(APP_BASE_URL, id, 'terminal'),
  notebook_endpoint_url: appBaseUrl(APP_BASE_URL, id, 'notebook'),
});
let docker: Docker | null = null;
function getDocker(): Docker {
  // Idle-socket timeout: a hung engine fails the call instead of hanging the request. Pull progress keeps a pull alive.
  if (!docker) docker = new Docker({ socketPath: '/var/run/docker.sock', timeout: Number(process.env.DOCKER_CLIENT_TIMEOUT_MS || 30_000) });
  return docker;
}
/** A Docker failure never blocks the lifecycle change in the database; it is logged instead. */
const computeFailed = (action: string, workspaceId: string) => (e: unknown) =>
  logger.warn('workspace compute action failed', { action, workspace_id: workspaceId, error: e instanceof Error ? e.message : String(e) });

/** identity-service (sole writer of api_keys) issues the key the workspace uses to call the gateway. Null when it cannot. */
async function issueWorkspaceKey(orgId: string, workspaceId: string, userId: string | undefined): Promise<string | null> {
  try {
    const r = await serviceFetch(`${UPSTREAM_IDENTITY}/internal/workspace-keys`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({ org_id: orgId, workspace_id: workspaceId, user_id: userId }),
    });
    const body = (await r.json().catch(() => ({}))) as { token?: string };
    return r.ok && body.token ? body.token : null;
  } catch {
    return null;
  }
}

/** Asks identity-service to extend the workspace's key when it is near expiry, so the containers keep their key. Returns how many were renewed, or null when identity could not be reached. */
async function renewWorkspaceKey(orgId: string, workspaceId: string): Promise<number | null> {
  try {
    const r = await serviceFetch(`${UPSTREAM_IDENTITY}/internal/workspace-keys/renew`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({ org_id: orgId, workspace_id: workspaceId }),
    });
    const body = (await r.json().catch(() => ({}))) as { renewed?: number };
    return r.ok ? body.renewed ?? 0 : null;
  } catch {
    return null;
  }
}

/** Renews the key of every running workspace (see key-renewal.ts). */
async function runKeyRenewal(): Promise<{ checked: number; renewed: number; failed: number }> {
  const { rows } = await getPool().query(`SELECT id, org_id FROM workspaces WHERE status = 'READY' AND deleted_at IS NULL`);
  return renewRunningKeys(rows, renewWorkspaceKey, (m, ctx) => logger.warn(m, ctx));
}

async function revokeWorkspaceKeys(orgId: string, workspaceId: string): Promise<void> {
  const r = await serviceFetch(`${UPSTREAM_IDENTITY}/internal/workspace-keys/revoke`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': orgId },
    body: JSON.stringify({ org_id: orgId, workspace_id: workspaceId }),
  });
  if (!r.ok) throw new Error(`identity_service_${r.status}`);
}

/** What a workspace container is told about the sandbox API: the gateway URL, and its own scoped key when one was issued. */
const sandboxEnv = (key: string | null) => [`SANDBOX_API_URL=${SANDBOX_API_URL}`, ...(key ? [`SANDBOX_API_KEY=${key}`] : [])];

/**
 * Starts compute for an existing workspace row and records it: container ids and app URLs. Then, in the
 * background, moves PROVISIONING to READY once the editor's healthcheck passes. Returns the compute error, if any.
 */
async function attachCompute(id: string, orgId: string, userId: string | undefined): Promise<string | null> {
  const pool = getPool();
  const key = await issueWorkspaceKey(orgId, id, userId);
  if (!key) logger.warn('workspace starts without an API key', { workspace_id: id });
  try {
    const compute = await startWorkspaceCompute(getDocker(), wsRef(id, orgId), COMPUTE, sandboxEnv(key));
    const urls = appUrls(id);
    await pool.query(
      `UPDATE workspaces SET container_id = $3, notebook_container_id = $4, endpoint_url = $5, terminal_endpoint_url = $6,
         notebook_endpoint_url = $7, host_port = NULL, terminal_host_port = NULL, notebook_host_port = NULL, updated_at = now()
       WHERE id = $1 AND org_id = $2`,
      [id, orgId, compute.containerId, compute.notebookContainerId, urls.endpoint_url, urls.terminal_endpoint_url, compute.notebookContainerId ? urls.notebook_endpoint_url : null],
    );
    void promoteWhenHealthy(id, orgId, compute.containerId);
    return null;
  } catch (e: unknown) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** PROVISIONING to READY when the editor is healthy, with the status log row in the same transaction. */
async function promoteWhenHealthy(id: string, orgId: string, containerId: string): Promise<void> {
  try {
    const healthy = await waitHealthy(getDocker(), containerId);
    if (!healthy) {
      logger.warn('workspace editor did not become healthy', { workspace_id: id });
      return;
    }
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const cur = await client.query(`SELECT status FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL FOR UPDATE`, [id, orgId]);
      if (cur.rows[0]?.status === 'PROVISIONING') {
        await client.query(
          `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason) VALUES ($1, $2, $3, 'PROVISIONING', 'READY', 'compute_healthy')`,
          [randomUUID(), orgId, id],
        );
        await client.query(`UPDATE workspaces SET status = 'READY', last_active_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, orgId]);
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    computeFailed('promote', id)(e);
  }
}

/**
 * Idle sweep: warn once at 80 percent of the idle budget, then mark ABANDONED and stop the compute.
 * One instance runs it at a time (Postgres advisory lock), so several replicas never double-notify.
 */
async function runIdleSweep(): Promise<{ warned: number; abandoned: number; skipped?: boolean }> {
  const client = await getPool().connect();
  try {
    const lock = await client.query(`SELECT pg_try_advisory_lock(hashtext('workspace-idle-sweep')) AS ok`);
    if (!lock.rows[0]?.ok) return { warned: 0, abandoned: 0, skipped: true };
    try {
      const toWarn = await client.query(
        `SELECT id, org_id, application_id, idle_timeout_minutes FROM workspaces
         WHERE status = 'READY' AND deleted_at IS NULL AND idle_warned_at IS NULL
           AND now() - last_active_at > (idle_timeout_minutes * 0.8) * interval '1 minute'`,
      );
      for (const w of toWarn.rows) {
        await client.query(`UPDATE workspaces SET idle_warned_at = now() WHERE id = $1 AND org_id = $2`, [w.id, w.org_id]);
        await notify(w.org_id, 'workspace_idle_warning', w.application_id || w.id, { workspace_id: w.id, idle_timeout_minutes: w.idle_timeout_minutes });
      }
      const toAbandon = await client.query(
        `SELECT id, org_id, application_id, container_id, notebook_container_id FROM workspaces
         WHERE status = 'READY' AND deleted_at IS NULL
           AND now() - last_active_at > idle_timeout_minutes * interval '1 minute'`,
      );
      for (const w of toAbandon.rows) {
        await client.query(
          `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason) VALUES ($1, $2, $3, 'READY', 'ABANDONED', 'idle_timeout')`,
          [randomUUID(), w.org_id, w.id],
        );
        await client.query(`UPDATE workspaces SET status = 'ABANDONED', updated_at = now() WHERE id = $1 AND org_id = $2`, [w.id, w.org_id]);
        // An abandoned workspace stops using compute; READY again resumes it.
        await pauseWorkspaceCompute(getDocker(), w.id, [w.container_id, w.notebook_container_id]).catch(computeFailed('idle_pause', w.id));
        await notify(w.org_id, 'workspace_abandoned', w.application_id || w.id, { workspace_id: w.id });
      }
      return { warned: toWarn.rows.length, abandoned: toAbandon.rows.length };
    } finally {
      await client.query(`SELECT pg_advisory_unlock(hashtext('workspace-idle-sweep'))`);
    }
  } finally {
    client.release();
  }
}

const UPSTREAM_NOTIFICATIONS = process.env.UPSTREAM_NOTIFICATIONS || 'http://127.0.0.1:3013';
const UPSTREAM_DIGITAL_ID = process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047';
const UPSTREAM_SYNTHETIC = process.env.UPSTREAM_SYNTHETIC || 'http://127.0.0.1:3008';

/** Asks synthetic-data-service (sole writer of synthetic_parties and workspace_dataset_state) to act on one workspace's datasets. */
async function askSyntheticData(path: string, orgId: string): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; error: string }> {
  try {
    const r = await serviceFetch(`${UPSTREAM_SYNTHETIC}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-org-id': orgId }, body: JSON.stringify({ org_id: orgId }) });
    const body = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return r.ok ? { ok: true, body } : { ok: false, error: String(body.error ?? `synthetic_data_service_${r.status}`) };
  } catch {
    return { ok: false, error: 'synthetic_data_service_unreachable' };
  }
}
/** When true, POST /workspaces requires a VERIFIED id_verification_id from digital-id-service. */
const DIGITAL_ID_REQUIRED = process.env.DIGITAL_ID_REQUIRED === '1';

async function notify(orgId: string, template: string, to: string, payload: Record<string, unknown>) {
  try {
    await serviceFetch(`${UPSTREAM_NOTIFICATIONS}/send`, {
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

  /** Existence check for another service (identity-service, M3-6). Service token only; answers yes or no for one organisation. */
  @Get('internal/orgs/:orgId/workspaces/:id')
  async existsInOrg(@Param('orgId') orgId: string, @Param('id') id: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    const r = await getPool().query(`SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    return { exists: (r.rowCount ?? 0) > 0 };
  }

  /** For workspace-ingress-service: owner, status and where each running app listens. Service token only. */
  @Get('internal/orgs/:orgId/workspaces/:id/routes')
  async routes(@Param('orgId') orgId: string, @Param('id') id: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    const r = await getPool().query(`SELECT org_id, status, container_id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (r.rowCount === 0) throw new NotFoundException({ error: 'workspace_not_found' });
    const w = r.rows[0];
    const routes = w.container_id && COMPUTE_ENABLED ? await workspaceRoutes(getDocker(), id) : {};
    return { org_id: w.org_id, status: w.status, routes };
  }

  @Get()
  async list(@Headers('x-org-id') orgId?: string, @Query('application_id') applicationId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const cols = `id, listing_id, application_id, status, dataset_bundle, endpoint_url, container_id, host_port,
                  terminal_endpoint_url, terminal_host_port, notebook_endpoint_url, notebook_container_id, notebook_host_port,
                  idle_timeout_minutes, last_active_at, idle_warned_at, created_at, updated_at, air_gapped, egress_policy_code`;
    const { rows } = applicationId
      ? await pool.query(
          `SELECT ${cols}
           FROM workspaces
           WHERE org_id = $1 AND application_id = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
          [org, applicationId],
        )
      : await pool.query(
          `SELECT ${cols}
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
    @Body()
    body: {
      listing_id?: string;
      application_id?: string;
      dataset_bundle?: string;
      id_verification_id?: string;
      idempotency_key?: string;
      workload_type?: string;
      profile_id?: string;
      sandbox_id?: string;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;

    // Idempotency (work order DEC-35/W19 section 10.3): a repeated request with the
    // same key returns the existing workspace instead of creating a duplicate.
    if (body.idempotency_key) {
      const existing = await pool.query(
        `SELECT id, org_id, status, lifecycle_state, listing_id, dataset_bundle, endpoint_url, container_id,
                terminal_endpoint_url, notebook_endpoint_url, notebook_container_id
         FROM workspaces WHERE org_id = $1 AND idempotency_key = $2 AND deleted_at IS NULL`,
        [org, body.idempotency_key],
      );
      if (existing.rowCount && existing.rowCount > 0) {
        const w = existing.rows[0];
        return {
          id: w.id,
          org_id: w.org_id,
          status: w.status,
          lifecycle_state: w.lifecycle_state,
          listing_id: w.listing_id,
          dataset_bundle: w.dataset_bundle,
          endpoint_url: w.endpoint_url,
          container_id: w.container_id,
          terminal_endpoint_url: w.terminal_endpoint_url,
          notebook_endpoint_url: w.notebook_endpoint_url,
          notebook_container_id: w.notebook_container_id,
          idempotent: true,
        };
      }
    }

    let digitalIdCheck: Record<string, unknown> | null = null;
    if (DIGITAL_ID_REQUIRED || body.id_verification_id) {
      if (!body.id_verification_id) {
        return {
          error: 'id_verification_id_required',
          note: 'Workspace provision requires a VERIFIED digital-id verification when DIGITAL_ID_REQUIRED=1',
        };
      }
      try {
        const r = await serviceFetch(`${UPSTREAM_DIGITAL_ID}/verifications/${body.id_verification_id}/check`, {
          headers: { 'x-org-id': org, 'x-requester-ref': 'workspace-provision' },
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

    const id = randomUUID();
    const datasetBundle = body.dataset_bundle || 'customers-10k';
    // The row exists before compute, so identity-service can confirm the workspace when it issues its key.
    const workloadType = body.workload_type || 'workspace';
    const profileId = body.profile_id || null;
    const sandboxId = body.sandbox_id || null;
    await pool.query(
      `INSERT INTO workspaces (id, org_id, listing_id, application_id, status, lifecycle_state, dataset_bundle, endpoint_url, idempotency_key, workload_type, profile_id, sandbox_id)
       VALUES ($1, $2, $3, $4, 'PROVISIONING', 'PROVISIONING', $5, $6, $7, $8, $9, $10)`,
      [id, org, body.listing_id || null, body.application_id || null, datasetBundle, `http://workspace-service:3010/${id}`, body.idempotency_key || null, workloadType, profileId, sandboxId],
    );
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    const computeError = COMPUTE_ENABLED ? await attachCompute(id, org, userId) : null;
    const row = (await pool.query(`SELECT endpoint_url, container_id, terminal_endpoint_url, notebook_endpoint_url, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2`, [id, org])).rows[0];
    const endpointUrl = row.endpoint_url;
    const containerId = row.container_id;
    const terminalEndpointUrl = row.terminal_endpoint_url;
    const notebookEndpointUrl = row.notebook_endpoint_url;
    const notebookContainerId = row.notebook_container_id;
    return {
      id,
      org_id: org,
      status: 'PROVISIONING',
      listing_id: body.listing_id || null,
      dataset_bundle: datasetBundle,
      endpoint_url: endpointUrl,
      container_id: containerId,
      terminal_endpoint_url: terminalEndpointUrl,
      notebook_endpoint_url: notebookEndpointUrl,
      notebook_container_id: notebookContainerId,
      compute_error: computeError,
      digital_id_check: digitalIdCheck,
      id_verification_id: body.id_verification_id || null,
      workload_type: workloadType,
      profile_id: profileId,
      sandbox_id: sandboxId,
      lifecycle_state: 'PROVISIONING',
    };
  }

  @Get(':id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (rows.length === 0) {
      return { error: 'workspace_not_found' };
    }
    return rows[0];
  }

  /**
   * Opens one workspace app for the caller: a one-time ticket (60 s) bound to this user, org, workspace and app.
   * The browser takes it to the app host, where workspace-ingress-service swaps it for a session cookie.
   * A write route, so the evidence interceptor records who opened which app and when.
   */
  @Post(':id/app-session')
  async appSession(@Param('id') id: string, @Body() body: { app?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const app = body?.app as WorkspaceApp;
    if (!WORKSPACE_APPS.includes(app)) throw new BadRequestException({ error: 'app_invalid', allowed: WORKSPACE_APPS });
    if (!SECRET_KEY) throw new ConflictException({ error: 'workspace_secret_key_not_configured' });
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const r = await getPool().query(`SELECT status, container_id, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (r.rowCount === 0) throw new NotFoundException({ error: 'workspace_not_found' });
    const w = r.rows[0];
    if (w.status !== 'READY' || !w.container_id) throw new ConflictException({ error: 'workspace_not_ready', status: w.status });
    if (app === 'notebook' && !w.notebook_container_id) throw new ConflictException({ error: 'workspace_has_no_notebook' });
    const ticket = signAppClaims(SECRET_KEY, { kind: 'ticket', w: id, o: org, u: userId || 'unknown', a: app, exp: Math.floor(Date.now() / 1000) + TICKET_TTL_SECONDS });
    const base = appBaseUrl(APP_BASE_URL, id, app);
    return { app, url: `${base}/__buffr/auth?ticket=${encodeURIComponent(ticket)}`, app_url: base, expires_in_seconds: TICKET_TTL_SECONDS };
  }

  /** Bumps the idle clock — call this from any endpoint that represents real
   *  activity inside a workspace (B13). Not yet wired to per-request traffic from
   *  every sandbox service; a workspace's own UI/session-keepalive is expected to
   *  call this, same as the pattern deferred in docs/open-questions.md U141. */
  @Post(':id/touch')
  async touch(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rowCount } = await pool.query(
      `UPDATE workspaces SET last_active_at = now(), idle_warned_at = NULL
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL AND status = 'READY'`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    if (!rowCount) {
      return { error: 'workspace_not_found_or_not_ready' };
    }
    return { id, touched: true };
  }

  /** Returns a workspace to a clean state: its environment is rebuilt from the image, so anything
   *  the participant wrote is gone. Usage records stay, because they are immutable. Recorded in the
   *  status log with the reason. */
  @Post(':id/reset')
  async reset(@Param('id') id: string, @Body() body: { reason?: string }, @Headers('x-user-id') userId?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const cur = await pool.query(
      `SELECT org_id, status, container_id, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    if (cur.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const w = cur.rows[0];
    if (w.status !== 'READY') {
      return { error: 'invalid_state', expected: 'READY', current: w.status };
    }
    let computeError: string | null = null;
    let rebuilt = false;
    if (COMPUTE_ENABLED && w.container_id) {
      // Keep the network: the rebuilt containers join it again. A fresh workspace key replaces the old one.
      await teardownWorkspaceCompute(getDocker(), id, [w.container_id, w.notebook_container_id], { removeNetwork: false }).catch(computeFailed('reset_teardown', id));
      await revokeWorkspaceKeys(w.org_id, id).catch(computeFailed('reset_revoke_key', id));
      computeError = await attachCompute(id, w.org_id, userId);
      rebuilt = !computeError;
      if (computeError) {
        await pool.query(
          `UPDATE workspaces SET container_id = NULL, host_port = NULL, terminal_endpoint_url = NULL, terminal_host_port = NULL,
             notebook_endpoint_url = NULL, notebook_container_id = NULL, notebook_host_port = NULL, updated_at = now()
           WHERE id = $1 AND org_id = $2`,
          [id, w.org_id],
        );
      }
    }
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'READY', 'READY', $4, $5)`,
      [randomUUID(), w.org_id, id, `dataset_reset: ${body?.reason || 'requested'}${computeError ? ` (rebuild failed: ${computeError})` : ''}`, userId || null],
    );
    if (rebuilt) await pool.query(`UPDATE workspaces SET last_active_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, w.org_id]);
    // G-060: synthetic-data-service owns the datasets, so it rotates this workspace's fingerprints and re-seeds its persons.
    // Other workspaces and the organisation-wide seed rows are untouched. A failure is reported, never hidden.
    const datasetReset = await askSyntheticData(`/workspace-datasets/${id}/reset`, w.org_id);
    const fingerprints = datasetReset.ok ? (datasetReset.body.datasets_reset as unknown[]) : [];
    return {
      id,
      reset: true,
      environment_rebuilt: rebuilt,
      compute_error: computeError,
      datasets_reset: fingerprints,
      ...(datasetReset.ok ? {} : { dataset_reset_error: datasetReset.error }),
      note: 'Reset affects only this workspace compute, its dataset fingerprints and its workspace-scoped synthetic persons. Audit and usage rows are retained. Bank account rows remain organisation-scoped until a schema owner adds workspace binding.',
    };
  }

  /** Usage metering. Records one immutable usage row. A record which would take the metric
   *  past its limit is refused and records nothing. Warns at the configured percent. */
  @Post(':id/usage')
  async recordUsage(@Param('id') id: string, @Body() body: { metric_code: string; quantity: number; note?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const ws = await pool.query(`SELECT org_id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (ws.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const metric = await this.loadMetric(pool, body.metric_code);
    if (!metric) {
      return { error: 'unknown_metric', metric_code: body.metric_code };
    }
    if (typeof body.quantity !== 'number' || !(body.quantity > 0)) {
      return { error: 'quantity_must_be_positive' };
    }
    const used = await this.usedInWindow(pool, id, metric, ws.rows[0].org_id);
    if (wouldExceed(used, body.quantity, metric)) {
      return { error: 'quota_exceeded', metric_code: metric.code, used, limit: metric.limit, unit: metric.unit };
    }
    await pool.query(
      `INSERT INTO workspace_usage_event (id, org_id, workspace_id, metric_code, quantity, note) VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), ws.rows[0].org_id, id, metric.code, body.quantity, body.note || null],
    );
    const after = used + body.quantity;
    return { metric_code: metric.code, used: after, limit: metric.limit, unit: metric.unit, state: quotaState(after, metric) };
  }

  /** Usage against every configured limit, so a participant sees a warning before a limit bites. */
  @Get(':id/usage')
  async usage(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const ws = await pool.query(`SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (ws.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const { rows } = await pool.query(`SELECT code, metadata FROM type_definition WHERE domain = 'workspace_usage_metric' AND active = true ORDER BY sort_order`);
    const metrics = [];
    for (const row of rows) {
      const m = metricFromRow(row);
      const used = await this.usedInWindow(pool, id, m, orgId || PLATFORM_OPERATOR_ORG_ID);
      metrics.push({ metric_code: m.code, used, limit: Number.isFinite(m.limit) ? m.limit : null, unit: m.unit, period: m.period, state: quotaState(used, m) });
    }
    return { workspace_id: id, metrics };
  }

  private async loadMetric(pool: ReturnType<typeof getPool>, code: string) {
    const { rows } = await pool.query(`SELECT code, metadata FROM type_definition WHERE domain = 'workspace_usage_metric' AND code = $1 AND active = true`, [code]);
    return rows.length ? metricFromRow(rows[0]) : null;
  }

  private async usedInWindow(pool: ReturnType<typeof getPool>, id: string, metric: ReturnType<typeof metricFromRow>, org: string): Promise<number> {
    const { rows } = await pool.query(
      `SELECT COALESCE(SUM(quantity), 0) AS used FROM workspace_usage_event WHERE workspace_id = $1 AND org_id = $4 AND metric_code = $2 AND recorded_at >= $3`,
      [id, metric.code, windowStart(new Date(), metric), org],
    );
    return Number(rows[0].used);
  }

  /** R126/T134 — regulator case officer or Buffr platform operator can stop an
   *  active workspace mid-test. Distinct reason from a routine SUSPENDED so the
   *  exit pack can tell an emergency stop apart from a normal pause. */
  @Post(':id/emergency-stop')
  async emergencyStop(
    @Param('id') id: string,
    @Body() body: { reason: string; stopped_by_user_id?: string; stopped_by_role?: string },
    @Headers('x-member-role') memberRole?: string,
  ) {
    if (!requirePlatformAdmin(memberRole)) {
      return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    }
    if (!body.reason) {
      return { error: 'reason_required' };
    }
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status, container_id, notebook_container_id FROM workspaces WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    if (current.rows[0].status !== 'READY') {
      return { error: 'invalid_state', expected: 'READY', current: current.rows[0].status };
    }
    const { org_id: orgId, container_id: containerId, notebook_container_id: notebookContainerId } = current.rows[0];
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'READY', 'SUSPENDED', $4, $5)`,
      [randomUUID(), orgId, id, `emergency_stop:${body.stopped_by_role || 'operator'}:${body.reason}`, body.stopped_by_user_id || null],
    );
    await pauseWorkspaceCompute(getDocker(), id, [containerId, notebookContainerId]).catch(computeFailed('emergency_stop', id));
    await pool.query(`UPDATE workspaces SET status = 'SUSPENDED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, orgId]);
    return { id, status: 'SUSPENDED', note: 'Emergency stop — audit-logged with actor and role, real session paused' };
  }

  /** B13/V148/W151 — idle-timeout sweep. Two-phase: warn workspaces crossing 80% of
   *  their idle budget (once), then auto-suspend (ABANDONED, distinct from an
   *  operator-initiated SUSPENDED) the ones that fully expired, stopping their compute.
   *  Runs on an interval inside the service (WORKSPACE_IDLE_SWEEP_SECONDS) under an
   *  advisory lock; this route runs the same sweep on demand. */
  @Post('sweep-idle')
  async sweepIdle(@Headers() headers: Record<string, string | string[] | undefined> = {}) {
    if (!isServiceCall(headers) && !requirePlatformAdmin(headers['x-member-role'])) {
      throw new UnauthorizedException({ error: 'scheduler_or_platform_admin_required' });
    }
    return runIdleSweep();
  }

  @Post(':id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status, lifecycle_state FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, callerOrg || PLATFORM_OPERATOR_ORG_ID]);
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const { org_id: orgId, status: fromCoarse, lifecycle_state: fromLifecycle } = current.rows[0];
    const coarseToLifecycle: Record<string, string> = {
      PROVISIONING: 'PROVISIONING', READY: 'RUNNING', SUSPENDED: 'STOPPING',
      ABANDONED: 'EXPIRED', DESTROYED: 'TERMINATED',
    };
    const lifecycleToCoarse: Record<string, string> = {
      REQUESTED: 'PROVISIONING', VALIDATING: 'PROVISIONING', QUEUED: 'PROVISIONING',
      PROVISIONING: 'PROVISIONING', STARTING: 'PROVISIONING', RUNNING: 'READY',
      STOPPING: 'SUSPENDED', TERMINATED: 'DESTROYED', FAILED: 'ABANDONED', EXPIRED: 'ABANDONED',
    };
    const requested = String(body.status);
    const toLifecycle = coarseToLifecycle[requested] || requested;
    const fromLc = String(fromLifecycle || coarseToLifecycle[String(fromCoarse)] || 'RUNNING');
    const allowed = await allowedNext(pool, 'workspace_lifecycle_state', fromLc);
    if (!allowed.includes(toLifecycle)) {
      return { error: 'invalid_transition', from: fromLc, to: toLifecycle, allowed };
    }
    const toCoarse = lifecycleToCoarse[toLifecycle] || requested;
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromCoarse, toCoarse, body.reason || null],
    );
    if (toCoarse === 'DESTROYED') {
      const current2 = await pool.query(
        `SELECT container_id, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2`,
        [id, orgId],
      );
      const containerId = current2.rows[0]?.container_id as string | null;
      const notebookContainerId = current2.rows[0]?.notebook_container_id as string | null;
      await teardownWorkspaceCompute(getDocker(), id, [containerId, notebookContainerId], { removeNetwork: true }).catch(computeFailed('destroy', id));
      await revokeWorkspaceKeys(orgId, id).catch(computeFailed('destroy_revoke_key', id));
      await pool.query(
        `UPDATE workspaces SET status = $1, endpoint_url = NULL, container_id = NULL, host_port = NULL,
           terminal_endpoint_url = NULL, terminal_host_port = NULL,
           notebook_endpoint_url = NULL, notebook_container_id = NULL, notebook_host_port = NULL,
           updated_at = now() WHERE id = $2 AND org_id = $3`,
        [toCoarse, id, orgId],
      );
      const dispose = await askSyntheticData(`/workspace-datasets/${id}/dispose`, orgId);
      return {
        id,
        status: toCoarse,
        lifecycle_state: toLifecycle,
        ...(dispose.ok ? {} : { dataset_dispose_error: dispose.error }),
        disposition:
          'Compute containers and the workspace network removed, and the workspace API key revoked. Dataset seed fingerprints for this workspace are soft-deleted. Audit events, usage metering and status log rows are retained. Platform operational logs are not wiped.',
      };
    } else if (toCoarse === 'SUSPENDED' || toCoarse === 'ABANDONED') {
      const current2 = await pool.query(
        `SELECT container_id, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2`,
        [id, orgId],
      );
      await pauseWorkspaceCompute(getDocker(), id, [current2.rows[0]?.container_id, current2.rows[0]?.notebook_container_id]).catch(computeFailed('suspend', id));
      await pool.query(`UPDATE workspaces SET status = $1, lifecycle_state = $4, updated_at = now() WHERE id = $2 AND org_id = $3`, [toCoarse, id, orgId, toLifecycle]);
    } else if (toCoarse === 'READY' && (fromCoarse === 'SUSPENDED' || fromCoarse === 'ABANDONED')) {
      const current2 = await pool.query(
        `SELECT container_id, notebook_container_id FROM workspaces WHERE id = $1 AND org_id = $2`,
        [id, orgId],
      );
      const containerId = current2.rows[0]?.container_id as string | null;
      if (containerId) {
        // App URLs stay the same; only the containers start again.
        // The containers keep the key they started with, so a key that lapsed while the workspace was paused is renewed in place.
        await resumeThenRenew(() => resumeWorkspaceCompute(getDocker(), id).catch(computeFailed('resume', id)), () => renewWorkspaceKey(orgId, id));
      }
      await pool.query(`UPDATE workspaces SET status = $1, lifecycle_state = $4, updated_at = now() WHERE id = $2 AND org_id = $3`, [toCoarse, id, orgId, toLifecycle]);
    } else {
      await pool.query(`UPDATE workspaces SET status = $1, lifecycle_state = $4, updated_at = now() WHERE id = $2 AND org_id = $3`, [toCoarse, id, orgId, toLifecycle]);
    }
    return { id, status: toCoarse, lifecycle_state: toLifecycle };
  }

  @Post(':id/egress-policy')
  async setEgressPolicy(@Param('id') id: string, @Body() body: { airGapped?: boolean; egressPolicyCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (rows.length === 0) return { error: 'workspace_not_found' };
    const airGapped = body?.airGapped === true;
    const policyCode = body?.egressPolicyCode?.trim().toUpperCase() || (airGapped ? 'DEFAULT_DENY' : 'ALLOW_LIST');
    await getPool().query(`UPDATE workspaces SET air_gapped = $1, egress_policy_code = $2, updated_at = now() WHERE id = $3 AND org_id = $4`, [airGapped, policyCode, id, org]);
    return { id, air_gapped: airGapped, egress_policy_code: policyCode };
  }

  @Get(':id/egress-decision')
  async egressDecision(@Param('id') id: string, @Query('destination') destination?: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT air_gapped, egress_policy_code FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (rows.length === 0) return { error: 'workspace_not_found' };
    const airGapped = rows[0].air_gapped === true;
    const policyCode = rows[0].egress_policy_code || 'ALLOW_LIST';
    const allowed = airGapped ? false : true;
    return { id, destination: destination || null, allowed, air_gapped: airGapped, egress_policy_code: policyCode, reason: allowed ? 'policy_allows' : 'air_gapped_default_deny' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('workspace-service');

async function bootstrap() {
  enforceBootGuard('workspace-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new DatabaseErrorFilter()); // a malformed id is a 400, an unreachable upstream a 503, never an unhandled 500
  hardenService(app, 'workspace-service');
  app.enableCors(corsOptions());
  // /internal/ routes carry the service token and check it in the handler; everything else needs a tenant.
  const tenant = createTenantMiddleware();
  app.use((req: { path?: string; headers: Record<string, string | string[] | undefined>; method?: string }, res: { status: (c: number) => { json: (b: unknown) => void } }, next: (e?: unknown) => void) =>
    (req.path ?? '').startsWith('/internal/') ? next() : tenant(req, res, next));
  await app.listen(Number(process.env.PORT) || 3010, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3010 });
  // Background pull, so the first provision does not wait on an image download.
  if (COMPUTE_ENABLED) void prewarmImages(getDocker());
  // In-process schedule for the idle sweep; the advisory lock keeps it to one replica at a time.
  if (IDLE_SWEEP_MS > 0) setInterval(() => void runIdleSweep().catch(computeFailed('idle_sweep', '*')), IDLE_SWEEP_MS).unref();
  // Key renewal is idempotent and cheap, so it runs hourly on every replica without a lock.
  if (COMPUTE_ENABLED) setInterval(() => void runKeyRenewal().catch(computeFailed('key_renewal', '*')), KEY_RENEWAL_MS).unref();
}
bootstrap();
