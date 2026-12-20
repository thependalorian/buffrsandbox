import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

const SERVICE_NAME = 'regulatory-reporting-service';
const PORT = 3064;
const UPSTREAM_AUDIT = process.env.UPSTREAM_AUDIT || 'http://127.0.0.1:3012';

type Headers_ = Record<string, string | undefined>;

const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;

function requireAuthority(headers: Headers_): void {
  if (headers['x-auth-trust-mode'] === 'service') return;
  const roles = ['REGULATOR', 'PLATFORM_ADMIN'];
  if (!headers['x-user-id'] || !roles.includes(String(headers['x-member-role'] || ''))) {
    throw new ForbiddenException('regulatory_reporting_authority_action_requires_a_regulator_or_platform_admin');
  }
}

async function audit(org: string, eventType: string, resourceType: string, resourceId: string, payload: Record<string, unknown>): Promise<void> {
  await recordAuditEvent({ orgId: org, eventType, resourceType, resourceId, payload });
}

async function oneOf(table: string, org: string, id: string): Promise<Record<string, any> | null> {
  const { rows } = await getPool().query(`SELECT * FROM ${table} WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  return rows[0] || null;
}

async function reportTypes(): Promise<string[]> {
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = 'regulatory_report_type' AND active = true ORDER BY sort_order`);
  return rows.map((r) => r.code as string);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, note: 'Simulation. No connection to real regulators or reporting systems.' };
  }

  @Get('report-types')
  async types() {
    return { report_types: await reportTypes() };
  }

  @Post('reports/:reportType')
  async submit(
    @Param('reportType') reportType: string,
    @Body() body: { reportRef?: string; reportingPeriodStart?: string; reportingPeriodEnd?: string; payload?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    const type = reportType.toUpperCase();
    const types = await reportTypes();
    if (!types.includes(type)) return { error: 'invalid_report_type', valid: types };
    if (body?.reportingPeriodStart && body?.reportingPeriodEnd && body.reportingPeriodEnd < body.reportingPeriodStart) {
      return { error: 'invalid_reporting_period' };
    }
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO regulatory_reports (id, org_id, report_type_code, report_ref, reporting_period_start, reporting_period_end, payload, status, submitted_by_user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'SUBMITTED',$8)`,
      [id, org, type, body?.reportRef || null, body?.reportingPeriodStart || null, body?.reportingPeriodEnd || null, body?.payload || {}, userId || null],
    );
    await getPool().query(
      `INSERT INTO regulatory_report_status_log (status_log_id, org_id, regulatory_report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1,$2,$3,NULL,'SUBMITTED',$4,$5)`,
      [randomUUID(), org, id, 'submitted', userId || null],
    );
    await audit(org, 'REGULATORY_REPORT_SUBMITTED', 'regulatory_report', id, { report_type: type, report_ref: body?.reportRef || null });
    return { id, status: 'SUBMITTED', report_type: type };
  }

  @Post('reports/:reportType/batch')
  async batch(
    @Param('reportType') reportType: string,
    @Body() body: { reports?: Array<{ reportRef?: string; reportingPeriodStart?: string; reportingPeriodEnd?: string; payload?: Record<string, unknown> }>; batchId?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    const type = reportType.toUpperCase();
    const types = await reportTypes();
    if (!types.includes(type)) return { error: 'invalid_report_type', valid: types };
    if (!Array.isArray(body?.reports) || body.reports.length === 0) return { error: 'reports_required' };
    const accepted: string[] = [];
    for (const r of body.reports) {
      const id = randomUUID();
      await getPool().query(
        `INSERT INTO regulatory_reports (id, org_id, report_type_code, report_ref, reporting_period_start, reporting_period_end, payload, status, submitted_by_user_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'SUBMITTED',$8)`,
        [id, org, type, r.reportRef || null, r.reportingPeriodStart || null, r.reportingPeriodEnd || null, r.payload || {}, userId || null],
      );
      await getPool().query(
        `INSERT INTO regulatory_report_status_log (status_log_id, org_id, regulatory_report_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1,$2,$3,NULL,'SUBMITTED',$4,$5)`,
        [randomUUID(), org, id, 'batch_submitted', userId || null],
      );
      accepted.push(id);
    }
    await audit(org, 'REGULATORY_REPORT_BATCH_SUBMITTED', 'regulatory_report', randomUUID(), { report_type: type, count: accepted.length, batch_id: body?.batchId || null });
    return { accepted, count: accepted.length, batch_id: body?.batchId || null };
  }

  @Get('reports')
  async list(@Query('reportType') reportType?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const params: unknown[] = [org];
    let sql = `SELECT id, report_type_code, report_ref, reporting_period_start, reporting_period_end, status, created_at FROM regulatory_reports WHERE org_id = $1 AND deleted_at IS NULL`;
    if (reportType) {
      params.push(reportType.toUpperCase());
      sql += ` AND report_type_code = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { reports: rows };
  }

  @Get('reports/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const r = await oneOf('regulatory_reports', org, id);
    return r || { error: 'report_not_found' };
  }

  @Post('reports/:id/status')
  async status(
    @Param('id') id: string,
    @Body() body: { status?: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Headers_ = {},
  ) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const r = await oneOf('regulatory_reports', org, id);
    if (!r) return { error: 'report_not_found' };
    const to = String(body?.status || '').toUpperCase();
    const from = r.status;
    const allowed = await allowedNext(getPool(), 'regulatory_report_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(
      `INSERT INTO regulatory_report_status_log (status_log_id, org_id, regulatory_report_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase(), userId || null],
    );
    await getPool().query(`UPDATE regulatory_reports SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await audit(org, 'REGULATORY_REPORT_STATUS_CHANGED', 'regulatory_report', id, { from, to });
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => {
  process.stderr.write(`${String(e)}\n`);
  process.exit(1);
});
