import { startService } from '@buffrsandbox/service-kit';
import { Body, Controller, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { allowedNext, appendStatusLog, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Reconciliation runs and breaks. Every money movement leaves a reconciliation artefact; a break is a difference between two records that should
 * agree. Owns: reconciliation_runs, reconciliation_run_status_log, reconciliation_breaks, reconciliation_break_status_log. Split from ledger-service,
 * which keeps accounts, journals and postings. A break is resolved by a status move with a reason, and a posted row is corrected by a reversal
 * journal in ledger-service, never edited here.
 */
const SERVICE_NAME = 'reconciliation-service';
const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3059 };
  }

  @Post('runs')
  async createRun(@Body() body: { counterparty_code: string; period_start: string; period_end: string }, @Headers('x-org-id') orgId?: string) {
    if (!body?.counterparty_code || !body.period_start || !body.period_end) return { error: 'counterparty_and_period_required' };
    const org = orgOf(orgId);
    const id = randomUUID();
    await getPool().query(`INSERT INTO reconciliation_runs (id, org_id, counterparty_code, status, period_start, period_end) VALUES ($1,$2,$3,'OPEN',$4,$5)`, [id, org, body.counterparty_code, body.period_start, body.period_end]);
    await appendStatusLog('reconciliation_run_status_log', 'run_id', { orgId: org, entityId: id, oldStatus: null, newStatus: 'OPEN', reason: 'opened' });
    return { id, status: 'OPEN' };
  }

  @Get('runs')
  async listRuns(@Headers('x-org-id') orgId?: string, @Query('status') status?: string) {
    const { rows } = await getPool().query(
      `SELECT id, counterparty_code, status, period_start, period_end, created_at FROM reconciliation_runs WHERE org_id = $1 AND deleted_at IS NULL AND ($2::text IS NULL OR status = $2) ORDER BY created_at DESC`,
      [orgOf(orgId), status || null],
    );
    return { runs: rows };
  }

  @Post('breaks')
  async createBreak(
    @Body() body: { run_id: string; break_type_code: string; internal_ref?: string; external_ref?: string; amount?: number; currency_code?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.run_id || !body.break_type_code) return { error: 'run_id_and_break_type_code_required' };
    const org = orgOf(orgId);
    const run = await getPool().query(`SELECT 1 FROM reconciliation_runs WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [body.run_id, org]);
    if (!run.rowCount) return { error: 'run_not_found' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reconciliation_breaks (id, org_id, run_id, break_type_code, status, internal_ref, external_ref, amount, currency_code) VALUES ($1,$2,$3,$4,'OPEN',$5,$6,$7,$8)`,
      [id, org, body.run_id, body.break_type_code, body.internal_ref || null, body.external_ref || null, body.amount ?? null, body.currency_code || 'NAD'],
    );
    await appendStatusLog('reconciliation_break_status_log', 'break_id', { orgId: org, entityId: id, oldStatus: null, newStatus: 'OPEN', reason: 'opened' });
    return { id, status: 'OPEN' };
  }

  @Get('breaks')
  async listBreaks(@Headers('x-org-id') orgId?: string, @Query('run_id') runId?: string, @Query('status') status?: string) {
    const { rows } = await getPool().query(
      `SELECT id, run_id, break_type_code, status, internal_ref, external_ref, amount, currency_code, created_at FROM reconciliation_breaks
        WHERE org_id = $1 AND deleted_at IS NULL AND ($2::uuid IS NULL OR run_id = $2) AND ($3::text IS NULL OR status = $3) ORDER BY created_at DESC`,
      [orgOf(orgId), runId || null, status || null],
    );
    return { breaks: rows };
  }

  /** Moves a break along the transitions its status configuration allows, with a reason; the log row is the record. */
  @Post('breaks/:id/status')
  async moveBreak(@Param('id') id: string, @Body() body: { status: string; reason: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    if (!body?.status || !body.reason?.trim()) return { error: 'status_and_reason_required' };
    const cur = await getPool().query(`SELECT status FROM reconciliation_breaks WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    if (!cur.rowCount) return { error: 'break_not_found' };
    const from = cur.rows[0].status as string;
    if (!(await allowedNext(getPool(), 'reconciliation_break_status', from)).includes(body.status)) return { error: 'invalid_transition', from, to: body.status };
    await appendStatusLog('reconciliation_break_status_log', 'break_id', { orgId: org, entityId: id, oldStatus: from, newStatus: body.status, reason: body.reason.trim() });
    await getPool().query(`UPDATE reconciliation_breaks SET status = $1, resolved_at = CASE WHEN $4::boolean THEN now() ELSE resolved_at END WHERE id = $2 AND org_id = $3`, [body.status, id, org, ['RESOLVED', 'AUTO_RESOLVED'].includes(body.status)]);
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: 3059 }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
