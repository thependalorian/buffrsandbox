import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { add, compare, fromMinor, toMinor } from '@buffrsandbox/money';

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
        amount: string | number;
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

    let debit = '0.00';
    let credit = '0.00';
    const resolved: Array<{
      accountId: string;
      direction: string;
      amount: string;
      narrative?: string;
    }> = [];

    for (const p of body.postings) {
      let amount: string;
      try {
        amount = fromMinor(toMinor(p.amount));
      } catch {
        return { error: 'invalid_posting_amount' };
      }
      if (compare(amount, '0.00') <= 0) return { error: 'invalid_posting_amount' };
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
      // A supplied account id must belong to the caller's organisation, or one tenant could post into another's ledger.
      const owned = await pool.query(`SELECT 1 FROM ledger_accounts WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [accountId, org]);
      if (owned.rowCount === 0) return { error: 'account_not_found', ledger_account_id: accountId };
      if (p.direction === 'DEBIT') debit = add(debit, amount);
      else credit = add(credit, amount);
      resolved.push({ accountId, direction: p.direction, amount, narrative: p.narrative });
    }

    if (compare(debit, credit) !== 0) {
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
      // The balance moves in one statement so two journals on the same account cannot read the same starting balance.
      const moved = await pool.query(
        `UPDATE ledger_accounts
         SET balance_available = balance_available + CASE WHEN $1 = 'DEBIT' THEN $2::numeric ELSE -$2::numeric END, updated_at = now()
         WHERE id = $3 AND org_id = $4
         RETURNING balance_available`,
        [p.direction, p.amount, p.accountId, org],
      );
      if (moved.rowCount === 0) return { error: 'account_not_found', ledger_account_id: p.accountId };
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
          moved.rows[0].balance_available,
          p.narrative || null,
        ],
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

}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('ledger-service');

async function bootstrap() {
  enforceBootGuard('ledger-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'ledger-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
