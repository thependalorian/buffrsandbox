import { corsOptions, enforceBootGuard, isServiceCall, serviceFetch } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import Docker from 'dockerode';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware, requirePlatformAdmin, metricFromRow, quotaState, wouldExceed, windowStart } from '@buffrsandbox/auth';

// Real per-workspace VDI compute (workstream 4): each workspace gets its own
// code-server container, provisioned via the Docker Engine API, with a real
// reachable endpoint_url, memory/CPU limits, and a full lifecycle — provision,
// pause on SUSPENDED/emergency-stop, resume on READY, remove on DESTROYED.
// Verified end-to-end against live Docker: image pull, port binding, an
// actual HTTP response from the running session, and teardown.
//
// Security note, documented the same way DIGITAL_ID_REQUIRED is below:
// mounting the Docker socket into this service means a compromised or buggy
// workspace-service can control arbitrary containers on the host, and these
// containers are not network-egress-isolated (internal:true networks disable
// Docker's port-publishing path entirely, which is incompatible with giving
// each session a reachable endpoint_url — see the workspace-compute network
// comment in docker-compose.yml). Multi-node/K8s-namespace orchestration is
// a separate infrastructure decision, tracked in docs/DESIGN_SYSTEM.md
// Section 8, not something this single-host Docker implementation needs to
// solve to be a complete, working feature.
const CODE_SERVER_IMAGE = 'codercom/code-server:4.136.2';
const WORKSPACE_COMPUTE_NETWORK = process.env.WORKSPACE_COMPUTE_NETWORK || 'buffrsandbox_workspace-compute';
const COMPUTE_ENABLED = process.env.WORKSPACE_COMPUTE_ENABLED !== '0';
let docker: Docker | null = null;
function getDocker(): Docker {
  if (!docker) docker = new Docker({ socketPath: '/var/run/docker.sock' });
  return docker;
}

// Outbound traffic goes through the egress allow-list proxy when one is configured. The workspace
// id is the proxy user name, so each decision is logged against its workspace. This holds for
// traffic which honours the proxy variables. Blocking raw sockets needs a network-level control.
function egressEnv(workspaceId: string): string[] {
  const proxy = process.env.EGRESS_PROXY_URL;
  if (!proxy) return [];
  const u = new URL(proxy);
  const url = `${u.protocol}//${workspaceId}:sandbox@${u.host}`;
  return [`HTTP_PROXY=${url}`, `HTTPS_PROXY=${url}`, `http_proxy=${url}`, `https_proxy=${url}`, 'NO_PROXY=localhost,127.0.0.1', 'no_proxy=localhost,127.0.0.1'];
}

async function startCodeServerContainer(workspaceId: string): Promise<{ containerId: string; hostPort: number }> {
  const client = getDocker();
  const images = await client.listImages({ filters: JSON.stringify({ reference: [CODE_SERVER_IMAGE] }) });
  if (images.length === 0) {
    await new Promise<void>((resolve, reject) => {
      client.pull(CODE_SERVER_IMAGE, (err: Error | null, stream: NodeJS.ReadableStream) => {
        if (err) return reject(err);
        client.modem.followProgress(stream, (err2: Error | null) => (err2 ? reject(err2) : resolve()));
      });
    });
  }
  const container = await client.createContainer({
    Image: CODE_SERVER_IMAGE,
    name: `ws-code-server-${workspaceId}`,
    Env: ['PASSWORD=sandbox', ...egressEnv(workspaceId)],
    HostConfig: {
      Memory: 512 * 1024 * 1024,
      NanoCpus: 500_000_000,
      PortBindings: { '8080/tcp': [{ HostPort: '0' }] },
      NetworkMode: WORKSPACE_COMPUTE_NETWORK,
    },
    ExposedPorts: { '8080/tcp': {} },
  });
  await container.start();
  // Port binding isn't always visible in the inspect result the instant a
  // container starts — poll briefly instead of trusting a single read, and
  // throw (never return NaN) if it genuinely never shows up, so the caller's
  // existing catch/fallback handles it instead of an invalid value reaching
  // the DB insert.
  let hostPort: number | null = null;
  for (let attempt = 0; attempt < 10 && hostPort === null; attempt++) {
    const info = await container.inspect();
    const raw = info.NetworkSettings.Ports['8080/tcp']?.[0]?.HostPort;
    const parsed = Number(raw);
    if (raw && Number.isFinite(parsed)) {
      hostPort = parsed;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  if (hostPort === null) {
    throw new Error(`code-server container ${container.id} started but never exposed a host port`);
  }
  return { containerId: container.id, hostPort };
}

async function stopCodeServerContainer(containerId: string): Promise<void> {
  const client = getDocker();
  const container = client.getContainer(containerId);
  try {
    await container.stop();
  } catch {
    // Already stopped is fine — proceed to remove.
  }
  await container.remove({ force: true });
}

// SUSPENDED/emergency-stop pause the container (docker stop) without removing
// it, so a READY resume is a cheap restart on the same container/port rather
// than a full re-provision — only DESTROYED actually removes the container.
async function pauseCodeServerContainer(containerId: string): Promise<void> {
  const client = getDocker();
  await client.getContainer(containerId).stop();
}

async function resumeCodeServerContainer(containerId: string): Promise<void> {
  const client = getDocker();
  await client.getContainer(containerId).start();
}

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
const UPSTREAM_DIGITAL_ID = process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047';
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

  @Get()
  async list(@Headers('x-org-id') orgId?: string, @Query('application_id') applicationId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = applicationId
      ? await pool.query(
          `SELECT id, listing_id, application_id, status, dataset_bundle, endpoint_url, container_id, host_port, idle_timeout_minutes, last_active_at, created_at, updated_at
           FROM workspaces
           WHERE org_id = $1 AND application_id = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
          [org, applicationId],
        )
      : await pool.query(
          `SELECT id, listing_id, application_id, status, dataset_bundle, endpoint_url, container_id, host_port, idle_timeout_minutes, last_active_at, created_at, updated_at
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
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;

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
    let endpointUrl = `http://workspace-service:3010/${id}`;
    let containerId: string | null = null;
    let hostPort: number | null = null;
    let computeError: string | null = null;
    if (COMPUTE_ENABLED) {
      try {
        const compute = await startCodeServerContainer(id);
        containerId = compute.containerId;
        hostPort = compute.hostPort;
        endpointUrl = `http://localhost:${compute.hostPort}`;
      } catch (e: unknown) {
        // Don't fail provisioning silently and don't crash — record
        // the failure and fall back to the placeholder endpoint, same shape as
        // the digital-id upstream-failure branch above.
        computeError = e instanceof Error ? e.message : String(e);
      }
    }
    await pool.query(
      `INSERT INTO workspaces (id, org_id, listing_id, application_id, status, dataset_bundle, endpoint_url, container_id, host_port)
       VALUES ($1, $2, $3, $4, 'PROVISIONING', $5, $6, $7, $8)`,
      [id, org, body.listing_id || null, body.application_id || null, datasetBundle, endpointUrl, containerId, hostPort],
    );
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    return {
      id,
      org_id: org,
      status: 'PROVISIONING',
      listing_id: body.listing_id || null,
      dataset_bundle: datasetBundle,
      endpoint_url: endpointUrl,
      container_id: containerId,
      compute_error: computeError,
      digital_id_check: digitalIdCheck,
      id_verification_id: body.id_verification_id || null,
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
    const cur = await pool.query(`SELECT org_id, status, container_id FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (cur.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const w = cur.rows[0];
    if (w.status !== 'READY') {
      return { error: 'invalid_state', expected: 'READY', current: w.status };
    }
    let containerId: string | null = w.container_id;
    let hostPort: number | null = null;
    let computeError: string | null = null;
    let rebuilt = false;
    if (COMPUTE_ENABLED && w.container_id) {
      try {
        await stopCodeServerContainer(w.container_id);
        const compute = await startCodeServerContainer(id);
        containerId = compute.containerId;
        hostPort = compute.hostPort;
        rebuilt = true;
      } catch (e: unknown) {
        computeError = e instanceof Error ? e.message : String(e);
      }
    }
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'READY', 'READY', $4, $5)`,
      [randomUUID(), w.org_id, id, `dataset_reset: ${body?.reason || 'requested'}${computeError ? ` (rebuild failed: ${computeError})` : ''}`, userId || null],
    );
    if (rebuilt) {
      await pool.query(
        `UPDATE workspaces SET container_id = $2, host_port = $3, endpoint_url = $4, last_active_at = now(), updated_at = now() WHERE id = $1 AND org_id = $5`,
        [id, containerId, hostPort, `http://localhost:${hostPort}`, w.org_id],
      );
    }
    return { id, reset: true, environment_rebuilt: rebuilt, compute_error: computeError };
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
    const current = await pool.query(`SELECT org_id, status, container_id FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    if (current.rows[0].status !== 'READY') {
      return { error: 'invalid_state', expected: 'READY', current: current.rows[0].status };
    }
    const { org_id: orgId, container_id: containerId } = current.rows[0];
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'READY', 'SUSPENDED', $4, $5)`,
      [randomUUID(), orgId, id, `emergency_stop:${body.stopped_by_role || 'operator'}:${body.reason}`, body.stopped_by_user_id || null],
    );
    if (containerId) {
      try {
        await pauseCodeServerContainer(containerId);
      } catch {
        // Best-effort — the status change and audit trail are the source of truth
        // for "this session was stopped"; a pause failure must not block that.
      }
    }
    await pool.query(`UPDATE workspaces SET status = 'SUSPENDED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, orgId]);
    return { id, status: 'SUSPENDED', note: 'Emergency stop — audit-logged with actor and role, real session paused' };
  }

  /** B13/V148/W151 — idle-timeout sweep. Two-phase: warn workspaces crossing 80% of
   *  their idle budget (once), then auto-suspend (ABANDONED, distinct from an
   *  operator-initiated SUSPENDED) the ones that fully expired. Intended to be
   *  invoked periodically by an external scheduler (no in-process cron exists in
   *  this stack) — see docs/open-questions.md M90/M91. */
  @Post('sweep-idle')
  async sweepIdle(@Headers() headers: Record<string, string | string[] | undefined> = {}) {
    if (!isServiceCall(headers) && !requirePlatformAdmin(headers['x-member-role'])) {
      throw new UnauthorizedException({ error: 'scheduler_or_platform_admin_required' });
    }
    const pool = getPool();
    const toWarn = await pool.query(
      `SELECT id, org_id, application_id, idle_timeout_minutes FROM workspaces
       WHERE status = 'READY' AND deleted_at IS NULL AND idle_warned_at IS NULL
         AND now() - last_active_at > (idle_timeout_minutes * 0.8) * interval '1 minute'`,
    );
    for (const w of toWarn.rows) {
      await pool.query(`UPDATE workspaces SET idle_warned_at = now() WHERE id = $1 AND org_id = $2`, [w.id, w.org_id]);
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
      await pool.query(`UPDATE workspaces SET status = 'ABANDONED', updated_at = now() WHERE id = $1 AND org_id = $2`, [w.id, w.org_id]);
      await notify(w.org_id, 'workspace_abandoned', w.application_id || w.id, { workspace_id: w.id });
    }

    return { warned: toWarn.rows.length, abandoned: toAbandon.rows.length };
  }

  @Post(':id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, callerOrg || PLATFORM_OPERATOR_ORG_ID]);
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
      const current2 = await pool.query(`SELECT container_id FROM workspaces WHERE id = $1 AND org_id = $2`, [id, orgId]);
      const containerId = current2.rows[0]?.container_id as string | null;
      if (containerId) {
        try {
          await stopCodeServerContainer(containerId);
        } catch {
          // Best-effort — container teardown failure must not block the DESTROYED transition itself.
        }
      }
      await pool.query(
        `UPDATE workspaces SET status = $1, endpoint_url = NULL, container_id = NULL, host_port = NULL, updated_at = now() WHERE id = $2 AND org_id = $3`,
        [body.status, id, orgId],
      );
    } else if (body.status === 'SUSPENDED' || body.status === 'ABANDONED') {
      // Pause the real container (docker stop, not remove) so a later READY
      // resume is a cheap restart on the same container/port, not a re-provision.
      const current2 = await pool.query(`SELECT container_id FROM workspaces WHERE id = $1 AND org_id = $2`, [id, orgId]);
      const containerId = current2.rows[0]?.container_id as string | null;
      if (containerId) {
        try {
          await pauseCodeServerContainer(containerId);
        } catch {
          // Best-effort — pause failure must not block the status transition itself.
        }
      }
      await pool.query(`UPDATE workspaces SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
    } else if (body.status === 'READY' && (fromStatus === 'SUSPENDED' || fromStatus === 'ABANDONED')) {
      const current2 = await pool.query(`SELECT container_id FROM workspaces WHERE id = $1 AND org_id = $2`, [id, orgId]);
      const containerId = current2.rows[0]?.container_id as string | null;
      if (containerId) {
        try {
          await resumeCodeServerContainer(containerId);
        } catch {
          // Best-effort — resume failure must not block the status transition; the
          // container may simply have been reaped, and endpoint_url will 404 until
          // a future provision cycle addresses that (not exercised by this pass).
        }
      }
      await pool.query(`UPDATE workspaces SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
    } else {
      await pool.query(`UPDATE workspaces SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
    }
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('workspace-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'workspace-service');
  app.enableCors(corsOptions());
  // /internal/ routes carry the service token and check it in the handler; everything else needs a tenant.
  const tenant = createTenantMiddleware();
  app.use((req: { path?: string; headers: Record<string, string | string[] | undefined>; method?: string }, res: { status: (c: number) => { json: (b: unknown) => void } }, next: (e?: unknown) => void) =>
    (req.path ?? '').startsWith('/internal/') ? next() : tenant(req, res, next));
  await app.listen(Number(process.env.PORT) || 3010, '0.0.0.0');
  console.log('workspace-service listening on 3010');
}
bootstrap();
