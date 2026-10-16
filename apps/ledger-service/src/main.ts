import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Product double-entry ledger + recon — B2. Owns ledger_* / reconciliation_*.
 * Distinct from niss_* settlement. Immutable postings; corrections = reverse journals.
 */
const SERVICE_NAME = 'ledger-service';
const PORT = Number(process.env.PORT) || 3030;


@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'PRODUCT_LEDGER' };
  }

  @Get('accounts')
  async listAccounts(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, account_code, display_name, account_type_code, currency_code,
              balance_available, balance_pending, balance_held
       FROM ledger_accounts
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY account_code`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { accounts: rows };
  }

  @Post('journals')
  async postJournal(
    @Body()
    body: {
      idempotency_key: string;
      description?: string;
      source_type?: string;
      source_id?: string;
      currency_code?: string;
      postings: Array<{
        ledger_account_id?: string;
        account_code?: string;
        direction: 'DEBIT' | 'CREDIT';
        amount: number;
        narrative?: string;
      }>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.idempotency_key || !Array.isArray(body.postings) || body.postings.length < 2) {
      return { error: 'idempotency_key_and_at_least_two_postings_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const currency = body.currency_code || 'NAD';
    const pool = getPool();

    const existing = await pool.query(
      `SELECT id, status FROM ledger_journals
       WHERE org_id = $1 AND idempotency_key = $2 AND deleted_at IS NULL`,
      [org, body.idempotency_key],
    );
    if (existing.rows.length > 0) {
      return { id: existing.rows[0].id, status: existing.rows[0].status, idempotent: true };
    }

    let debit = 0;
    let credit = 0;
    const resolved: Array<{
      accountId: string;
      direction: string;
      amount: number;
      narrative?: string;
    }> = [];

    for (const p of body.postings) {
      const amount = Number(p.amount);
      if (!Number.isFinite(amount) || amount <= 0) return { error: 'invalid_posting_amount' };
      if (!['DEBIT', 'CREDIT'].includes(p.direction)) return { error: 'invalid_direction' };
      let accountId = p.ledger_account_id;
      if (!accountId && p.account_code) {
        const a = await pool.query(
          `SELECT id FROM ledger_accounts WHERE org_id = $1 AND account_code = $2 AND deleted_at IS NULL`,
          [org, p.account_code],
        );
        if (a.rows.length === 0) return { error: 'account_not_found', account_code: p.account_code };
        accountId = a.rows[0].id;
      }
      if (!accountId) return { error: 'ledger_account_id_or_account_code_required' };
      if (p.direction === 'DEBIT') debit += amount;
      else credit += amount;
      resolved.push({ accountId, direction: p.direction, amount, narrative: p.narrative });
    }

    if (Math.abs(debit - credit) > 0.005) {
      return { error: 'unbalanced_journal', debit, credit };
    }

    const journalId = randomUUID();
    await pool.query(
      `INSERT INTO ledger_journals
         (id, org_id, idempotency_key, status, description, source_type, source_id, currency_code, posted_at)
       VALUES ($1,$2,$3,'POSTED',$4,$5,$6,$7,now())`,
      [
        journalId,
        org,
        body.idempotency_key,
        body.description || null,
        body.source_type || null,
        body.source_id || null,
        currency,
      ],
    );
    await pool.query(
      `INSERT INTO ledger_journal_status_log
         (status_log_id, org_id, journal_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'POSTED','posted')`,
      [randomUUID(), org, journalId],
    );

    for (const p of resolved) {
      const bal = await pool.query(
        `SELECT balance_available FROM ledger_accounts WHERE id = $1 AND org_id = $2`,
        [p.accountId, org],
      );
      const before = Number(bal.rows[0]?.balance_available || 0);
      const after = p.direction === 'DEBIT' ? before + p.amount : before - p.amount;
      await pool.query(
        `INSERT INTO ledger_postings
           (id, org_id, journal_id, ledger_account_id, direction, amount, currency_code,
            balance_after_available, narrative)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          randomUUID(),
          org,
          journalId,
          p.accountId,
          p.direction,
          p.amount,
          currency,
          after,
          p.narrative || null,
        ],
      );
      await pool.query(
        `UPDATE ledger_accounts SET balance_available = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
        [after, p.accountId, org],
      );
    }

    return { id: journalId, status: 'POSTED', debit, credit };
  }

  @Get('journals/:id')
  async getJournal(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const j = await pool.query(
      `SELECT * FROM ledger_journals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (j.rows.length === 0) return { error: 'journal_not_found' };
    const postings = await pool.query(
      `SELECT id, ledger_account_id, direction, amount, currency_code, balance_after_available, narrative, created_at
       FROM ledger_postings WHERE journal_id = $1 AND org_id = $2 ORDER BY created_at`,
      [id, org],
    );
    return { journal: j.rows[0], postings: postings.rows };
  }

  @Post('reconciliation/runs')
  async createReconRun(
    @Body()
    body: { counterparty_code: string; period_start: string; period_end: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.counterparty_code || !body.period_start || !body.period_end) {
      return { error: 'counterparty_and_period_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reconciliation_runs
         (id, org_id, counterparty_code, status, period_start, period_end)
       VALUES ($1,$2,$3,'OPEN',$4,$5)`,
      [id, org, body.counterparty_code, body.period_start, body.period_end],
    );
    await getPool().query(
      `INSERT INTO reconciliation_run_status_log
         (status_log_id, org_id, run_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'OPEN','opened')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'OPEN' };
  }

  @Post('reconciliation/breaks')
  async createBreak(
    @Body()
    body: {
      run_id: string;
      break_type_code: string;
      internal_ref?: string;
      external_ref?: string;
      amount?: number;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.run_id || !body.break_type_code) {
      return { error: 'run_id_and_break_type_code_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reconciliation_breaks
         (id, org_id, run_id, break_type_code, status, internal_ref, external_ref, amount, currency_code)
       VALUES ($1,$2,$3,$4,'OPEN',$5,$6,$7,$8)`,
      [
        id,
        org,
        body.run_id,
        body.break_type_code,
        body.internal_ref || null,
        body.external_ref || null,
        body.amount ?? null,
        body.currency_code || 'NAD',
      ],
    );
    await getPool().query(
      `INSERT INTO reconciliation_break_status_log
         (status_log_id, org_id, break_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'OPEN','opened')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'OPEN' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('ledger-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'ledger-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
