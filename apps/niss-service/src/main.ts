import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import type { PoolClient } from 'pg';
import { compare, GRIDLOCK_DEMO, simulate, validateScenario, type Config, type Participant, type SimPayment } from './liquidity';

/**
 * NISS — RTGS final settlement. Owns niss_* tables.
 * Finality: SETTLED rows are never UPDATEd; corrections are reverse settlements.
 */
const SERVICE_NAME = 'niss-service';
const UPSTREAM_SADC = process.env.UPSTREAM_SADC_RTGS || 'http://127.0.0.1:3028';


async function logSettlementStatus(
  client: PoolClient,
  orgId: string,
  settlementId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await client.query(
    `INSERT INTO niss_settlement_status_log
       (status_log_id, org_id, settlement_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, settlementId, oldStatus, newStatus, reason],
  );
}

type Position = {
  debtor_participant_code: string;
  creditor_participant_code: string;
  net_amount: number;
  currency_code?: string;
};

async function ensureLiquidity(
  client: PoolClient,
  orgId: string,
  participantCode: string,
  needed: number,
  currency: string,
): Promise<{ ok: boolean; drawn?: number; reason?: string }> {
  const acct = await client.query(
    `SELECT id, balance FROM niss_settlement_accounts
     WHERE org_id = $1 AND participant_code = $2 AND currency_code = $3 AND deleted_at IS NULL
     FOR UPDATE`,
    [orgId, participantCode, currency],
  );
  if (acct.rowCount === 0) {
    return { ok: false, reason: 'account_missing' };
  }
  let balance = Number(acct.rows[0].balance);
  if (balance >= needed) return { ok: true };

  // Phase 3 facilities if present
  try {
    const shortfall = needed - balance;
    const mrr = await client.query(
      `SELECT id, amount, eligible_intraday_pct FROM niss_mrr_positions
       WHERE org_id = $1 AND participant_code = $2 AND currency_code = $3 AND deleted_at IS NULL
       FOR UPDATE`,
      [orgId, participantCode, currency],
    );
    let drawn = 0;
    if (mrr.rowCount && mrr.rowCount > 0) {
      const row = mrr.rows[0];
      const eligible = (Number(row.amount) * Number(row.eligible_intraday_pct || 25)) / 100;
      const use = Math.min(shortfall - drawn, eligible);
      if (use > 0) {
        drawn += use;
        await client.query(
          `INSERT INTO niss_liquidity_draws
             (id, org_id, participant_code, facility_code, amount, currency_code, settlement_account_id)
           VALUES ($1, $2, $3, 'MRR_INTRADAY', $4, $5, $6)`,
          [randomUUID(), orgId, participantCode, use.toFixed(2), currency, acct.rows[0].id],
        );
      }
    }
    if (balance + drawn < needed) {
      const ilfNeed = needed - balance - drawn;
      await client.query(
        `INSERT INTO niss_liquidity_draws
           (id, org_id, participant_code, facility_code, amount, currency_code, settlement_account_id)
         VALUES ($1, $2, $3, 'INTRADAY_LIQUIDITY', $4, $5, $6)`,
        [randomUUID(), orgId, participantCode, ilfNeed.toFixed(2), currency, acct.rows[0].id],
      );
      drawn += ilfNeed;
    }
    if (drawn > 0) {
      await client.query(
        `UPDATE niss_settlement_accounts
         SET balance = balance + $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
        [drawn.toFixed(2), acct.rows[0].id, orgId],
      );
      return { ok: true, drawn };
    }
  } catch {
    // facilities table may not exist yet
  }

  if (balance < needed) {
    return { ok: false, reason: 'insufficient_liquidity' };
  }
  return { ok: true };
}

async function applyPositions(
  client: PoolClient,
  orgId: string,
  settlementId: string,
  positions: Position[],
  queueOnFail: boolean,
): Promise<{ status: string; detail?: string }> {
  for (const pos of positions) {
    const amount = Number(pos.net_amount);
    const currency = pos.currency_code || 'NAD';
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const liq = await ensureLiquidity(
      client,
      orgId,
      pos.debtor_participant_code,
      amount,
      currency,
    );
    if (!liq.ok) {
      if (queueOnFail) {
        try {
          await client.query(
            `INSERT INTO niss_settlement_queue
               (id, org_id, settlement_id, priority_code, status, reason)
             VALUES ($1, $2, $3, 'RETAIL', 'QUEUED', $4)`,
            [randomUUID(), orgId, settlementId, liq.reason || 'insufficient_liquidity'],
          );
        } catch {
          /* queue table may be absent pre-0028 */
        }
        return { status: 'QUEUED', detail: liq.reason };
      }
      return { status: 'REJECTED', detail: liq.reason };
    }

    const debit = await client.query(
      `UPDATE niss_settlement_accounts
       SET balance = balance - $1, updated_at = now()
       WHERE org_id = $2 AND participant_code = $3 AND currency_code = $4 AND deleted_at IS NULL
       RETURNING balance`,
      [amount.toFixed(2), orgId, pos.debtor_participant_code, currency],
    );
    const credit = await client.query(
      `UPDATE niss_settlement_accounts
       SET balance = balance + $1, updated_at = now()
       WHERE org_id = $2 AND participant_code = $3 AND currency_code = $4 AND deleted_at IS NULL
       RETURNING balance`,
      [amount.toFixed(2), orgId, pos.creditor_participant_code, currency],
    );
    if (debit.rowCount === 0 || credit.rowCount === 0) {
      return { status: 'REJECTED', detail: 'settlement_account_missing' };
    }
    await client.query(
      `INSERT INTO niss_settlement_entries
         (id, org_id, settlement_id, participant_code, direction, amount, currency_code, balance_after)
       VALUES ($1, $2, $3, $4, 'DEBIT', $5, $6, $7)`,
      [
        randomUUID(),
        orgId,
        settlementId,
        pos.debtor_participant_code,
        amount.toFixed(2),
        currency,
        Number(debit.rows[0].balance),
      ],
    );
    await client.query(
      `INSERT INTO niss_settlement_entries
         (id, org_id, settlement_id, participant_code, direction, amount, currency_code, balance_after)
       VALUES ($1, $2, $3, $4, 'CREDIT', $5, $6, $7)`,
      [
        randomUUID(),
        orgId,
        settlementId,
        pos.creditor_participant_code,
        amount.toFixed(2),
        currency,
        Number(credit.rows[0].balance),
      ],
    );
  }
  return { status: 'SETTLED' };
}

@Controller()
class AppController {
  /** The built-in gridlock scenario, so a supervisor can run the simulation with no setup. Amounts are in cents. */
  @Get('liquidity/scenario')
  liquidityScenario() {
    return { ...GRIDLOCK_DEMO, currency_code: 'NAD', note: 'Simulation. Not connected to any operator.' };
  }

  /** Runs a scenario under one configuration, or under all four when none is given. Stateless: nothing is stored. */
  @Post('liquidity/simulate')
  liquiditySimulate(@Body() body: { participants?: Participant[]; payments?: SimPayment[]; algorithm?: Config['algorithm']; offset?: boolean }) {
    const participants = body.participants ?? GRIDLOCK_DEMO.participants;
    const payments = body.payments ?? GRIDLOCK_DEMO.payments;
    const err = validateScenario(participants, payments);
    if (err) {
      return { error: err };
    }
    if (body.algorithm) {
      if (!['FIFO', 'BYPASS'].includes(body.algorithm)) {
        return { error: 'algorithm_must_be_FIFO_or_BYPASS' };
      }
      return { currency_code: 'NAD', results: [simulate(participants, payments, { algorithm: body.algorithm, offset: !!body.offset })] };
    }
    return { currency_code: 'NAD', results: compare(participants, payments) };
  }

  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3027, role: 'RTGS' };
  }

  @Get('accounts')
  async accounts(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT participant_code, currency_code, balance, updated_at
       FROM niss_settlement_accounts
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY participant_code`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { accounts: rows };
  }

  @Get('participants')
  async participants(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT participant_code, display_name, role_code, active, metadata
       FROM rail_participants WHERE org_id = $1 AND rail_code = 'NISS' AND deleted_at IS NULL
       ORDER BY participant_code`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { participants: rows };
  }

  @Post('settlements/from-clearing')
  async fromClearing(
    @Body()
    body: {
      batch_id: string;
      stream_code?: string;
      positions: Position[];
      priority_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body.batch_id || !Array.isArray(body.positions)) {
      return { error: 'invalid_request' };
    }
    const settlementId = randomUUID();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO niss_settlements
           (id, org_id, source_type, source_id, priority_code, status, metadata)
         VALUES ($1, $2, 'NAMCLEAR_BATCH', $3, $4, 'QUEUED', $5)`,
        [
          settlementId,
          org,
          body.batch_id,
          body.priority_code || 'RETAIL',
          JSON.stringify({ stream_code: body.stream_code || null }),
        ],
      );
      await logSettlementStatus(client, org, settlementId, null, 'QUEUED', 'from_clearing');

      const result = await applyPositions(client, org, settlementId, body.positions, true);
      await client.query(
        `UPDATE niss_settlements
         SET status = $1, settled_at = CASE WHEN $1 = 'SETTLED' THEN now() ELSE NULL END
         WHERE id = $2 AND org_id = $3`,
        [result.status, settlementId, org],
      );
      await logSettlementStatus(client, org, settlementId, 'QUEUED', result.status, result.detail || 'applied');
      await client.query('COMMIT');
      return { id: settlementId, status: result.status, detail: result.detail || null };
    } catch (e: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      return { error: 'settlement_failed', detail: e instanceof Error ? e.message : String(e) };
    } finally {
      client.release();
    }
  }

  @Post('settlements/rtgs')
  async rtgs(
    @Body()
    body: {
      debtor_participant_code: string;
      creditor_participant_code: string;
      amount: number;
      currency_code?: string;
      cross_border?: boolean;
      description?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const amount = Number(body.amount);
    if (
      !body.debtor_participant_code ||
      !body.creditor_participant_code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return { error: 'invalid_rtgs_request' };
    }

    if (body.cross_border) {
      try {
        const r = await serviceFetch(`${UPSTREAM_SADC}/payments`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': org, 'idempotency-key': `niss-xb-${randomUUID()}` },
          body: JSON.stringify(body),
        });
        return await r.json();
      } catch (e: unknown) {
        return {
          error: 'sadc_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const settlementId = randomUUID();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO niss_settlements
           (id, org_id, source_type, source_id, priority_code, status, metadata)
         VALUES ($1, $2, 'RTGS_SINGLE', NULL, 'HIGH_VALUE', 'QUEUED', $3)`,
        [settlementId, org, JSON.stringify({ description: body.description || null })],
      );
      await logSettlementStatus(client, org, settlementId, null, 'QUEUED', 'rtgs_single');
      const result = await applyPositions(
        client,
        org,
        settlementId,
        [
          {
            debtor_participant_code: body.debtor_participant_code,
            creditor_participant_code: body.creditor_participant_code,
            net_amount: amount,
            currency_code: body.currency_code || 'NAD',
          },
        ],
        true,
      );
      await client.query(
        `UPDATE niss_settlements
         SET status = $1, settled_at = CASE WHEN $1 = 'SETTLED' THEN now() ELSE NULL END
         WHERE id = $2 AND org_id = $3`,
        [result.status, settlementId, org],
      );
      await logSettlementStatus(client, org, settlementId, 'QUEUED', result.status, result.detail || 'rtgs');
      await client.query('COMMIT');
      return { id: settlementId, status: result.status, detail: result.detail || null };
    } catch (e: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      return { error: 'rtgs_failed', detail: e instanceof Error ? e.message : String(e) };
    } finally {
      client.release();
    }
  }

  @Get('settlements/:id')
  async getSettlement(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, source_type, source_id, priority_code, status, currency_code, created_at, settled_at, metadata
       FROM niss_settlements WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'settlement_not_found' };
    const entries = await getPool().query(
      `SELECT participant_code, direction, amount, currency_code, balance_after, created_at
       FROM niss_settlement_entries WHERE settlement_id = $1 AND org_id = $2
       ORDER BY created_at`,
      [id, org],
    );
    return { ...rows[0], entries: entries.rows };
  }

  @Get('queue')
  async queue(@Headers('x-org-id') orgId?: string) {
    try {
      const { rows } = await getPool().query(
        `SELECT id, settlement_id, priority_code, status, reason, created_at
         FROM niss_settlement_queue
         WHERE org_id = $1 AND status = 'QUEUED' AND deleted_at IS NULL
         ORDER BY CASE priority_code WHEN 'HIGH_VALUE' THEN 0 ELSE 1 END, created_at`,
        [orgId || PLATFORM_OPERATOR_ORG_ID],
      );
      return { queue: rows };
    } catch {
      return { queue: [], note: 'queue_schema_pending' };
    }
  }

  @Post('liquidity/draw')
  async liquidityDraw(
    @Body()
    body: {
      participant_code: string;
      facility_code: string;
      amount: number;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const amount = Number(body.amount);
    if (!body.participant_code || !body.facility_code || !Number.isFinite(amount) || amount <= 0) {
      return { error: 'invalid_draw' };
    }
    try {
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        const acct = await client.query(
          `SELECT id FROM niss_settlement_accounts
           WHERE org_id = $1 AND participant_code = $2 AND currency_code = $3 AND deleted_at IS NULL
           FOR UPDATE`,
          [org, body.participant_code, body.currency_code || 'NAD'],
        );
        if (acct.rowCount === 0) {
          await client.query('ROLLBACK');
          return { error: 'account_not_found' };
        }
        const id = randomUUID();
        await client.query(
          `INSERT INTO niss_liquidity_draws
             (id, org_id, participant_code, facility_code, amount, currency_code, settlement_account_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            id,
            org,
            body.participant_code,
            body.facility_code,
            amount.toFixed(2),
            body.currency_code || 'NAD',
            acct.rows[0].id,
          ],
        );
        await client.query(
          `UPDATE niss_settlement_accounts
           SET balance = balance + $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
          [amount.toFixed(2), acct.rows[0].id, org],
        );
        await client.query('COMMIT');
        return { id, status: 'DRAWN', amount };
      } catch (e: unknown) {
        await client.query('ROLLBACK').catch(() => {});
        return { error: 'draw_failed', detail: e instanceof Error ? e.message : String(e) };
      } finally {
        client.release();
      }
    } catch (e: unknown) {
      return { error: 'liquidity_schema_pending', detail: e instanceof Error ? e.message : String(e) };
    }
  }

  @Get('mrr')
  async mrr(@Headers('x-org-id') orgId?: string, @Query('participant_code') code?: string) {
    try {
      const { rows } = code
        ? await getPool().query(
            `SELECT participant_code, amount, eligible_intraday_pct, currency_code
             FROM niss_mrr_positions
             WHERE org_id = $1 AND participant_code = $2 AND deleted_at IS NULL`,
            [orgId || PLATFORM_OPERATOR_ORG_ID, code],
          )
        : await getPool().query(
            `SELECT participant_code, amount, eligible_intraday_pct, currency_code
             FROM niss_mrr_positions WHERE org_id = $1 AND deleted_at IS NULL`,
            [orgId || PLATFORM_OPERATOR_ORG_ID],
          );
      return { mrr: rows };
    } catch {
      return { mrr: [], note: 'mrr_schema_pending' };
    }
  }

  @Get('collateral')
  async collateral(@Headers('x-org-id') orgId?: string) {
    try {
      const { rows } = await getPool().query(
        `SELECT participant_code, face_value, currency_code, facility_code
         FROM niss_collateral_positions WHERE org_id = $1 AND deleted_at IS NULL`,
        [orgId || PLATFORM_OPERATOR_ORG_ID],
      );
      return { collateral: rows };
    } catch {
      return { collateral: [], note: 'collateral_schema_pending' };
    }
  }

  @Get('compliance/summary')
  async complianceSummary(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const settled = await getPool().query(
      `SELECT count(*)::int AS n FROM niss_settlements
       WHERE org_id = $1 AND status = 'SETTLED' AND deleted_at IS NULL`,
      [org],
    );
    return {
      service: SERVICE_NAME,
      settled_count: settled.rows[0]?.n || 0,
      fidelity: 'sandbox_rtgs',
      auto_licence: false,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('niss-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'niss-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3027, '0.0.0.0');
  console.log('niss-service listening on 3027');
}
bootstrap();
