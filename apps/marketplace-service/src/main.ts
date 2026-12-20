import { startService } from '@buffrsandbox/service-kit';
import { serviceAuthHeaders, serviceFetch, safeFetchText, UnsafeUrlError } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';

import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, allowedNext } from '@buffrsandbox/db';
import { requirePlatformAdmin } from '@buffrsandbox/auth';
import { listingAssuranceLevels } from './assurance.js';

async function logAuditEvent(orgId: string, eventType: string, resourceId: string, payload: Record<string, unknown>) {
  await recordAuditEvent({ orgId, eventType, resourceType: 'marketplace', resourceId, payload });
}

type OpenApiSpecShape = { paths?: Record<string, unknown>; openapi?: string; swagger?: string };

/** Structural validation only — confirms the document parses and declares paths, not
 *  full JSON Schema conformance. Real enough to catch "no spec"/"broken spec"/"not
 *  actually OpenAPI", which is the gap docs/PRD.md names (#3). */
function validateOpenApiDocument(doc: unknown): { status: string; specFormat: string | null; pathCount: number; findings: Record<string, unknown> } {
  if (!doc || typeof doc !== 'object') {
    return { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'not_a_json_object' } };
  }
  const spec = doc as OpenApiSpecShape;
  const specFormat = spec.openapi ? 'OPENAPI3' : spec.swagger ? 'SWAGGER2' : null;
  if (!specFormat) {
    return { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'missing_openapi_or_swagger_version_field' } };
  }
  if (!spec.paths || typeof spec.paths !== 'object' || Object.keys(spec.paths).length === 0) {
    return { status: 'INVALID', specFormat, pathCount: 0, findings: { reason: 'no_paths_declared' } };
  }
  return { status: 'VALID', specFormat, pathCount: Object.keys(spec.paths).length, findings: {} };
}

function evaluateConformance(
  paths: string[],
  requiredSubstrings: string[],
): { status: string; matched: string[]; missing: string[] } {
  const matched = requiredSubstrings.filter((needle) => paths.some((p) => p.includes(needle)));
  const missing = requiredSubstrings.filter((needle) => !matched.includes(needle));
  const status = missing.length === 0 ? 'PASS' : matched.length === 0 ? 'FAIL' : 'PARTIAL';
  return { status, matched, missing };
}

@Controller()
class AppController {
  /** Live per-request telemetry for this organisation's marketplace traffic: the latest requests and
   *  a rolling summary per path (count, error rate, median and 95th percentile latency). */
  @Get('telemetry')
  async telemetry(@Headers('x-org-id') orgId?: string, @Query('limit') limitParam?: string, @Query('minutes') minutesParam?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const limit = Math.min(Number(limitParam) || 50, 200);
    const minutes = Math.min(Math.max(Number(minutesParam) || 60, 1), 1440);
    const traces = await pool.query(
      `SELECT method, path, status_code, duration_ms, created_at FROM api_request_traces
       WHERE org_id = $1 AND service = 'marketplace-service' ORDER BY created_at DESC LIMIT $2`,
      [org, limit],
    );
    const summary = await pool.query(
      `SELECT path, count(*)::int AS requests,
              round(100.0 * count(*) FILTER (WHERE status_code >= 500) / count(*), 1) AS error_percent,
              round(percentile_cont(0.5) WITHIN GROUP (ORDER BY duration_ms)::numeric, 0) AS p50_ms,
              round(percentile_cont(0.95) WITHIN GROUP (ORDER BY duration_ms)::numeric, 0) AS p95_ms
       FROM api_request_traces
       WHERE org_id = $1 AND service = 'marketplace-service' AND created_at > now() - make_interval(mins => $2)
       GROUP BY path ORDER BY requests DESC LIMIT 20`,
      [org, minutes],
    );
    return { service: 'marketplace-service', window_minutes: minutes, traces: traces.rows, summary: summary.rows };
  }

  @Get('health')
  health() {
    return { status: 'ok', service: 'marketplace-service', port: 3009 };
  }

  @Get('listings')
  async listings(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = status
      ? await pool.query(
          `SELECT id, vendor_org_id, slug, title, category, status, created_at
           FROM marketplace_listings WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [org, status],
        )
      : await pool.query(
          `SELECT id, vendor_org_id, slug, title, category, status, created_at
           FROM marketplace_listings WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [org],
        );
    const listings = [];
    for (const row of rows) {
      const assurance_levels = await listingAssuranceLevels(pool, row.id, org);
      listings.push({
        ...row,
        assurance_levels,
        pre_integrated: false,
        assurance_note:
          'None of these levels means regulator-approved or production-ready. Pre-integrated is never claimed without a running-endpoint test.',
      });
    }
    return { listings };
  }

  @Get('listings/:id/assurance')
  async listingAssurance(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const found = await pool.query(
      `SELECT id FROM marketplace_listings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (found.rowCount === 0) return { error: 'listing_not_found' };
    return {
      listing_id: id,
      assurance_levels: await listingAssuranceLevels(pool, id, org),
      pre_integrated: false,
      assurance_note:
        'None of these levels means regulator-approved or production-ready. Pre-integrated is never claimed without a running-endpoint test.',
    };
  }

  @Post('listings')
  async createListing(
    @Body() body: { title: string; slug: string; category: string; vendor_org_id?: string; openapi_uri?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO marketplace_listings (id, org_id, vendor_org_id, slug, title, category, status, openapi_uri)
       VALUES ($1, $2, $3, $4, $5, $6, 'DRAFT', $7)`,
      [id, org, body.vendor_org_id || org, body.slug, body.title, body.category, body.openapi_uri || null],
    );
    await pool.query(
      `INSERT INTO marketplace_listing_status_log (status_log_id, org_id, listing_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, org_id: org, status: 'DRAFT', slug: body.slug, title: body.title, category: body.category };
  }

  @Post('listings/:id/transition')
  async transitionListing(@Param('id') id: string, @Body() body: { status: string; reason?: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM marketplace_listings WHERE id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    if (current.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = await allowedNext(pool, 'listing_status', String(fromStatus));
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    // A vendor can't honestly commit to a listing fee unless publishing actually
    // requires one — gate DRAFT -> PUBLISHED on a paid/waived invoice existing.
    // A promo/free category satisfies this automatically (its invoice auto-resolves
    // to WAIVED on creation), so this is never a hardcoded bypass.
    if (body.status === 'PUBLISHED') {
      const paidInvoice = await pool.query(
        `SELECT id FROM marketplace_listing_invoices
         WHERE listing_id = $1 AND status IN ('PAID', 'WAIVED') AND deleted_at IS NULL LIMIT 1`,
        [id],
      );
      if (paidInvoice.rowCount === 0) {
        return { error: 'invoice_required', detail: 'listing has no paid or waived invoice' };
      }
    }
    await pool.query(
      `INSERT INTO marketplace_listing_status_log (status_log_id, org_id, listing_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE marketplace_listings SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
    return { id, status: body.status };
  }

  /** Resolve the active fee for a listing's category and create an invoice.
   *  A zero-amount resolved fee (e.g. a PROMO_FREE tier) auto-resolves to WAIVED —
   *  config decides that, not a code branch. */
  @Post('listings/:id/invoice')
  async createInvoice(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const listing = await pool.query(
      `SELECT org_id, vendor_org_id, category FROM marketplace_listings WHERE id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const { org_id: orgId, vendor_org_id: vendorOrgId, category } = listing.rows[0];

    const schedule = await pool.query(
      `SELECT id, amount, currency_code FROM marketplace_fee_schedule
       WHERE org_id = $1 AND category = $2 AND deleted_at IS NULL
         AND active_from <= now() AND (active_to IS NULL OR active_to > now())
       ORDER BY active_from DESC LIMIT 1`,
      [orgId, category],
    );
    const fee = schedule.rows[0] || { id: null, amount: 0, currency_code: 'NAD' };
    const status = Number(fee.amount) === 0 ? 'WAIVED' : 'PENDING';

    const id_ = randomUUID();
    await pool.query(
      `INSERT INTO marketplace_listing_invoices
         (id, org_id, listing_id, vendor_org_id, fee_schedule_id, amount, currency_code, status, paid_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id_, orgId, id, vendorOrgId, fee.id, fee.amount, fee.currency_code, status, status === 'WAIVED' ? new Date() : null],
    );
    await logAuditEvent(orgId, 'MARKETPLACE_INVOICE_CREATED', id_, { listing_id: id, amount: fee.amount, status });
    await pool.query(
      `INSERT INTO marketplace_listing_invoice_status_log (status_log_id, org_id, invoice_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, $4, 'created')`,
      [randomUUID(), orgId, id_, status],
    );
    return { id: id_, listing_id: id, amount: fee.amount, currency_code: fee.currency_code, status };
  }

  @Get('listings/:id/invoices')
  async listInvoices(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const { rows } = await getPool().query(
      `SELECT id, amount, currency_code, status, paid_at, created_at
       FROM marketplace_listing_invoices WHERE listing_id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    return { listing_id: id, invoices: rows };
  }

  /** Operator-only — marks a PENDING invoice PAID after manual/offline reconciliation.
   *  No external payment gateway is integrated; this records the commitment a
   *  vendor already made — no external payment gateway is integrated. */
  @Post('invoices/:id/mark-paid')
  async markInvoicePaid(
    @Param('id') id: string,
    @Headers('x-member-role') memberRole?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    if (!requirePlatformAdmin(memberRole)) {
      return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    }
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM marketplace_listing_invoices WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) {
      return { error: 'invoice_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    if (fromStatus !== 'PENDING') {
      return { error: 'invalid_transition', from: fromStatus, to: 'PAID' };
    }
    await pool.query(
      `UPDATE marketplace_listing_invoices SET status = 'PAID', paid_at = now(), paid_by_user_id = $1, updated_at = now()
       WHERE id = $2 AND org_id = $3`,
      [userId || null, id, orgId],
    );
    await logAuditEvent(orgId, 'MARKETPLACE_INVOICE_PAID', id, {});
    await pool.query(
      `INSERT INTO marketplace_listing_invoice_status_log (status_log_id, org_id, invoice_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'PENDING', 'PAID', 'manual_reconciliation', $4)`,
      [randomUUID(), orgId, id, userId || null],
    );
    return { id, status: 'PAID' };
  }

  @Post('listings/:id/evaluation-invites')
  async createEvaluationInvite(
    @Param('id') id: string,
    @Body() body: { vendor_org_id: string; message?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const listing = await pool.query(`SELECT org_id FROM marketplace_listings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId || PLATFORM_OPERATOR_ORG_ID]);
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const hostOrgId = orgId || PLATFORM_OPERATOR_ORG_ID;
    const inviteId = randomUUID();
    await pool.query(
      `INSERT INTO evaluation_invites (id, org_id, listing_id, vendor_org_id, host_org_id, status, invite_message)
       VALUES ($1, $2, $3, $4, $5, 'INVITED', $6)`,
      [inviteId, hostOrgId, id, body.vendor_org_id, hostOrgId, body.message || null],
    );
    await logAuditEvent(hostOrgId, 'EVALUATION_INVITE_CREATED', inviteId, { listing_id: id, vendor_org_id: body.vendor_org_id });
    await pool.query(
      `INSERT INTO evaluation_invite_status_log (status_log_id, org_id, invite_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'INVITED', 'created')`,
      [randomUUID(), hostOrgId, inviteId],
    );
    return { id: inviteId, listing_id: id, vendor_org_id: body.vendor_org_id, status: 'INVITED' };
  }

  @Get('evaluation-invites')
  async listEvaluationInvites(
    @Query('listing_id') listingId?: string,
    @Query('status') status?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const clauses = ['org_id = $1', 'deleted_at IS NULL'];
    const params: string[] = [org];
    if (listingId) {
      params.push(listingId);
      clauses.push(`listing_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      clauses.push(`status = $${params.length}`);
    }
    const { rows } = await pool.query(
      `SELECT id, listing_id, vendor_org_id, host_org_id, workspace_id, status, invite_message, decline_reason, cancel_reason, created_at
       FROM evaluation_invites WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT 100`,
      params,
    );
    return { invites: rows };
  }

  @Post('evaluation-invites/:id/accept')
  async acceptEvaluationInvite(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, listing_id, status FROM evaluation_invites WHERE id = $1 AND vendor_org_id = $2 AND deleted_at IS NULL`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    if (current.rowCount === 0) {
      return { error: 'invite_not_found' };
    }
    const { org_id: orgId, listing_id: listingId, status: fromStatus } = current.rows[0];
    if (fromStatus !== 'INVITED') {
      return { error: 'invalid_transition', from: fromStatus, to: 'ACCEPTED' };
    }

    let workspace: Record<string, unknown> | null = null;
    const upstream = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';
    try {
      const r = await serviceFetch(`${upstream}/`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': orgId },
        body: JSON.stringify({ listing_id: listingId }),
      });
      workspace = await r.json();
    } catch {
      // Best-effort — an unreachable workspace-service must not block acceptance itself.
    }
    const workspaceId = (workspace?.id as string | undefined) || null;

    await pool.query(
      `UPDATE evaluation_invites SET status = 'ACCEPTED', workspace_id = $1, updated_at = now() WHERE id = $2 AND vendor_org_id = $3`,
      [workspaceId, id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    await logAuditEvent(orgId, 'EVALUATION_INVITE_ACCEPTED', id, { workspace_id: workspaceId });
    await pool.query(
      `INSERT INTO evaluation_invite_status_log (status_log_id, org_id, invite_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'INVITED', 'ACCEPTED', 'accepted_by_vendor')`,
      [randomUUID(), orgId, id],
    );
    return { id, status: 'ACCEPTED', workspace };
  }

  @Post('evaluation-invites/:id/decline')
  async declineEvaluationInvite(@Param('id') id: string, @Body() body: { reason: string }, @Headers('x-org-id') callerOrg?: string) {
    if (!body.reason) {
      return { error: 'reason_required' };
    }
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM evaluation_invites WHERE id = $1 AND vendor_org_id = $2 AND deleted_at IS NULL`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    if (current.rowCount === 0) {
      return { error: 'invite_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    if (fromStatus !== 'INVITED') {
      return { error: 'invalid_transition', from: fromStatus, to: 'DECLINED' };
    }
    await pool.query(
      `UPDATE evaluation_invites SET status = 'DECLINED', decline_reason = $1, updated_at = now() WHERE id = $2 AND vendor_org_id = $3`,
      [body.reason, id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    await logAuditEvent(orgId, 'EVALUATION_INVITE_DECLINED', id, { reason: body.reason });
    await pool.query(
      `INSERT INTO evaluation_invite_status_log (status_log_id, org_id, invite_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'INVITED', 'DECLINED', $4)`,
      [randomUUID(), orgId, id, body.reason],
    );
    return { id, status: 'DECLINED' };
  }

  @Post('evaluation-invites/:id/cancel')
  async cancelEvaluationInvite(@Param('id') id: string, @Body() body: { reason: string }, @Headers('x-org-id') callerOrg?: string) {
    if (!body.reason) {
      return { error: 'reason_required' };
    }
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status, workspace_id FROM evaluation_invites WHERE id = $1 AND host_org_id = $2 AND deleted_at IS NULL`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    if (current.rowCount === 0) {
      return { error: 'invite_not_found' };
    }
    const { org_id: orgId, status: fromStatus, workspace_id: workspaceId } = current.rows[0];
    if (!['INVITED', 'ACCEPTED'].includes(fromStatus)) {
      return { error: 'invalid_transition', from: fromStatus, to: 'CANCELLED' };
    }
    await pool.query(
      `UPDATE evaluation_invites SET status = 'CANCELLED', cancel_reason = $1, updated_at = now() WHERE id = $2 AND host_org_id = $3`,
      [body.reason, id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    await logAuditEvent(orgId, 'EVALUATION_INVITE_CANCELLED', id, { reason: body.reason, workspace_id: workspaceId });
    await pool.query(
      `INSERT INTO evaluation_invite_status_log (status_log_id, org_id, invite_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, 'CANCELLED', $5)`,
      [randomUUID(), orgId, id, fromStatus, body.reason],
    );
    if (workspaceId) {
      const upstream = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';
      try {
        await serviceFetch(`${upstream}/${workspaceId}/transition`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': orgId },
          body: JSON.stringify({ status: 'SUSPENDED', reason: 'evaluation_cancelled' }),
        });
      } catch {
        // Best-effort — cancellation itself still succeeds even if the workspace suspend call fails.
      }
    }
    return { id, status: 'CANCELLED' };
  }

  @Post('listings/:id/test-in-sandbox')
  async testInSandbox(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(`SELECT id FROM marketplace_listings WHERE id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL`, [id, orgId || PLATFORM_OPERATOR_ORG_ID]);
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const upstream = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';
    try {
      const r = await serviceFetch(`${upstream}/`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': orgId || PLATFORM_OPERATOR_ORG_ID },
        body: JSON.stringify({ listing_id: id }),
      });
      const workspace = await r.json();
      return { listing_id: id, workspace };
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      return { error: 'upstream_unavailable', detail };
    }
  }

  /** OpenAPI rendering/validation on a listing's declared spec (docs/PRD.md gap #3). */
  @Post('listings/:id/openapi/validate')
  async validateListingOpenApi(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(
      `SELECT org_id, openapi_uri FROM marketplace_listings WHERE id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const org = listing.rows[0].org_id || orgId || PLATFORM_OPERATOR_ORG_ID;
    const uri: string | null = listing.rows[0].openapi_uri;
    let result: { status: string; specFormat: string | null; pathCount: number; findings: Record<string, unknown> };
    if (!uri) {
      result = { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'no_openapi_uri_on_listing' } };
    } else {
      try {
        const r = await safeFetchText(uri);
        if (r.status < 200 || r.status >= 300) {
          result = { status: 'UNREACHABLE', specFormat: null, pathCount: 0, findings: { http_status: r.status } };
        } else {
          result = validateOpenApiDocument(JSON.parse(r.text));
        }
      } catch (e: unknown) {
        result = { status: 'UNREACHABLE', specFormat: null, pathCount: 0, findings: { detail: e instanceof UnsafeUrlError ? e.reason : e instanceof Error ? e.message : String(e) } };
      }
    }
    const recordId = randomUUID();
    await pool.query(
      `INSERT INTO listing_openapi_validations (id, org_id, listing_id, status, spec_format, path_count, findings)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [recordId, org, id, result.status, result.specFormat, result.pathCount, JSON.stringify(result.findings)],
    );
    return { id: recordId, listing_id: id, status: result.status, spec_format: result.specFormat, path_count: result.pathCount, findings: result.findings };
  }

  @Get('listings/:id/openapi/validations')
  async listingOpenApiValidations(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, status, spec_format, path_count, findings, created_at
       FROM listing_openapi_validations WHERE listing_id = $1 AND org_id = $2 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 20`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    return { listing_id: id, validations: rows };
  }

  /** Cross-vendor conformance testing against a category baseline (docs/PRD.md gap #3):
   *  does this listing's declared OpenAPI spec cover the paths a vendor in this
   *  category is expected to expose (e.g. AIS needs /accounts, /transactions,
   *  /consents)? Baselines are config (type_definition), not code. */
  @Post('listings/:id/conformance-tests')
  async runConformanceTest(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(
      `SELECT org_id, category, openapi_uri FROM marketplace_listings WHERE id = $1 AND (org_id = $2 OR vendor_org_id = $2) AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const { org_id: listingOrg, category, openapi_uri: uri } = listing.rows[0];
    const org = listingOrg || orgId || PLATFORM_OPERATOR_ORG_ID;

    const baseline = await pool.query(
      `SELECT metadata FROM type_definition
       WHERE domain = 'marketplace_conformance_baseline' AND code = $1 AND active = true`,
      [String(category || '').toUpperCase()],
    );
    if (baseline.rowCount === 0) {
      const recordId = randomUUID();
      await pool.query(
        `INSERT INTO listing_conformance_results
           (id, org_id, listing_id, category_code, status, required_paths_total, required_paths_matched, findings)
         VALUES ($1, $2, $3, $4, 'SKIPPED_NO_BASELINE', 0, 0, $5)`,
        [recordId, org, id, category || 'UNKNOWN', JSON.stringify({ reason: 'no_conformance_baseline_for_category' })],
      );
      return { id: recordId, listing_id: id, status: 'SKIPPED_NO_BASELINE', category };
    }
    const requiredSubstrings: string[] = baseline.rows[0].metadata?.required_path_substrings || [];

    let paths: string[] = [];
    let fetchError: string | null = null;
    if (uri) {
      try {
        const r = await safeFetchText(uri);
        const doc = JSON.parse(r.text) as OpenApiSpecShape;
        paths = doc?.paths ? Object.keys(doc.paths) : [];
      } catch (e: unknown) {
        fetchError = e instanceof Error ? e.message : String(e);
      }
    } else {
      fetchError = 'no_openapi_uri_on_listing';
    }

    const evalResult = evaluateConformance(paths, requiredSubstrings);
    const status = fetchError ? 'FAIL' : evalResult.status;
    const findings = fetchError ? { reason: fetchError } : { matched: evalResult.matched, missing: evalResult.missing };
    const recordId = randomUUID();
    await pool.query(
      `INSERT INTO listing_conformance_results
         (id, org_id, listing_id, category_code, status, required_paths_total, required_paths_matched, findings)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [recordId, org, id, category, status, requiredSubstrings.length, evalResult.matched.length, JSON.stringify(findings)],
    );
    return {
      id: recordId,
      listing_id: id,
      category,
      status,
      required_paths_total: requiredSubstrings.length,
      required_paths_matched: evalResult.matched.length,
      findings,
    };
  }

  @Get('listings/:id/conformance-tests')
  async listConformanceResults(@Param('id') id: string, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, category_code, status, required_paths_total, required_paths_matched, findings, created_at
       FROM listing_conformance_results WHERE listing_id = $1 AND org_id = $2 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 20`,
      [id, callerOrg || PLATFORM_OPERATOR_ORG_ID],
    );
    return { listing_id: id, results: rows };
  }

  // Scorecards are an evaluating org's own private judgment of a listing --
  // must be scoped to the requester's org_id like GET /listings and
  // GET /challenges already are (Wiebe schema tenancy rule: org_id on every
  // operational query). Previously had no org_id filter at all, so any org
  // could read every other org's evaluation scores for a listing.
  @Get('scorecards')
  async scorecards(@Query('listing_id') listingId?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = listingId
      ? await pool.query(
          `SELECT id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, created_at
           FROM vendor_scorecards WHERE org_id = $1 AND listing_id = $2 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [org, listingId],
        )
      : await pool.query(
          `SELECT id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, created_at
           FROM vendor_scorecards WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`,
          [org],
        );
    return { scorecards: rows };
  }

  @Post('scorecards')
  async createScorecard(
    @Body()
    body: {
      listing_id: string;
      workspace_id?: string;
      performance_score?: number;
      security_score?: number;
      compliance_score?: number;
      cost_score?: number;
      evidence?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO vendor_scorecards
         (id, org_id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, evidence)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5, $6, $7, $8, $9)`,
      [
        id,
        org,
        body.listing_id,
        body.workspace_id || null,
        body.performance_score ?? null,
        body.security_score ?? null,
        body.compliance_score ?? null,
        body.cost_score ?? null,
        JSON.stringify(body.evidence || {}),
      ],
    );
    return { id, listing_id: body.listing_id, status: 'DRAFT' };
  }

  @Get('challenges')
  async challenges(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT id, host_org_id, title, status, brief, created_at
       FROM corporate_challenges WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [org],
    );
    return { challenges: rows };
  }

  @Post('challenges')
  async createChallenge(@Body() body: { title: string; brief?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO corporate_challenges (id, org_id, host_org_id, title, status, brief)
       VALUES ($1, $2, $3, $4, 'OPEN', $5)`,
      [id, org, org, body.title, body.brief || null],
    );
    await pool.query(
      `INSERT INTO corporate_challenge_status_log (status_log_id, org_id, challenge_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'OPEN', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, host_org_id: org, title: body.title, status: 'OPEN' };
  }

  @Post('compliance-apps')
  async createComplianceApp(@Body() body: { listingId?: string; complianceDomainCode?: string; metadata?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.complianceDomainCode?.trim()) return { error: 'compliance_domain_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO marketplace_compliance_apps (id, org_id, listing_id, compliance_domain_code, metadata, status) VALUES ($1,$2,$3,$4,$5,'DRAFT')`,
      [id, org, body.listingId || null, body.complianceDomainCode.trim().toUpperCase(), body.metadata || {}],
    );
    await getPool().query(
      `INSERT INTO marketplace_compliance_app_status_log (status_log_id, org_id, marketplace_compliance_app_id, old_status, new_status, reason) VALUES ($1,$2,$3,NULL,'DRAFT',$4)`,
      [randomUUID(), org, id, 'created'],
    );
    await logAuditEvent(org, 'MARKETPLACE_COMPLIANCE_APP_CREATED', id, { compliance_domain_code: body.complianceDomainCode.trim().toUpperCase() });
    return { id, status: 'DRAFT' };
  }

  @Get('compliance-apps')
  async listComplianceApps(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const params: unknown[] = [org];
    let sql = `SELECT id, listing_id, compliance_domain_code, status, created_at FROM marketplace_compliance_apps WHERE org_id = $1 AND deleted_at IS NULL`;
    if (status) {
      params.push(status.toUpperCase());
      sql += ` AND status = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { compliance_apps: rows };
  }

  @Get('compliance-apps/:id')
  async getComplianceApp(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT * FROM marketplace_compliance_apps WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    return rows[0] || { error: 'compliance_app_not_found' };
  }

  @Post('compliance-apps/:id/status')
  async complianceAppStatus(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT status FROM marketplace_compliance_apps WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (!rows.length) return { error: 'compliance_app_not_found' };
    const from = rows[0].status;
    const to = String(body?.status || '').toUpperCase();
    const allowed = await allowedNext(getPool(), 'compliance_app_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(`INSERT INTO marketplace_compliance_app_status_log (status_log_id, org_id, marketplace_compliance_app_id, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)`, [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase()]);
    await getPool().query(`UPDATE marketplace_compliance_apps SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await logAuditEvent(org, 'MARKETPLACE_COMPLIANCE_APP_STATUS_CHANGED', id, { from, to });
    return { id, status: to };
  }

}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'marketplace-service', port: 3009, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
