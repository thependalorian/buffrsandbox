import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Namclear — ACH clearing (EnDo / EnCr). Owns namclear_* tables.
 * Nets instructions and submits obligations to niss-service over HTTP.
 */
const SERVICE_NAME = 'namclear-service';
const UPSTREAM_NISS = process.env.UPSTREAM_NISS || 'http://127.0.0.1:3027';


async function logInstructionStatus(
  orgId: string,
  instructionId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO namclear_clearing_instruction_status_log
       (status_log_id, org_id, instruction_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, instructionId, oldStatus, newStatus, reason],
  );
}

async function logBatchStatus(
  orgId: string,
  batchId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO namclear_batch_status_log
       (status_log_id, org_id, batch_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, batchId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3026, role: 'ACH_CLEARING' };
  }

  @Get('participants')
  async participants(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT participant_code, display_name, active, metadata
       FROM rail_participants
       WHERE org_id = $1 AND rail_code = 'NAMCLEAR' AND deleted_at IS NULL
       ORDER BY participant_code`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { participants: rows };
  }

  @Post('instructions')
  async submitInstruction(
    @Body()
    body: {
      debtor_participant_code: string;
      creditor_participant_code: string;
      amount: number;
      currency_code?: string;
      stream_code?: string;
      payment_order_id?: string;
      metadata?: Record<string, unknown>;
      cycle_id?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const amount = Number(body.amount);
    const stream = body.stream_code || 'EnCr';
    if (!['EnDo', 'EnCr'].includes(stream)) {
      return { error: 'unsupported_stream', supported: ['EnDo', 'EnCr'] };
    }
    if (
      !body.debtor_participant_code ||
      !body.creditor_participant_code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return { error: 'invalid_instruction' };
    }

    // Cut-off check when cycles table exists (0028); soft-fail open if no cycle
    const cycleCheck = await getPool().query(
      `SELECT id, cut_off_at, status FROM namclear_settlement_cycles
       WHERE org_id = $1 AND status = 'OPEN' AND deleted_at IS NULL
       ORDER BY cut_off_at ASC LIMIT 1`,
      [org],
    ).catch(() => ({ rows: [] as Array<{ id: string; cut_off_at: string; status: string }> }));

    if (cycleCheck.rows.length > 0) {
      const cycle = cycleCheck.rows[0];
      if (new Date(cycle.cut_off_at).getTime() < Date.now()) {
        return { error: 'past_cut_off', cycle_id: cycle.id, cut_off_at: cycle.cut_off_at };
      }
    }

    const id = randomUUID();
    await getPool().query(
      `INSERT INTO namclear_clearing_instructions
         (id, org_id, stream_code, debtor_participant_code, creditor_participant_code,
          amount, currency_code, status, payment_order_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'RECEIVED', $8, $9)`,
      [
        id,
        org,
        stream,
        body.debtor_participant_code,
        body.creditor_participant_code,
        amount,
        body.currency_code || 'NAD',
        body.payment_order_id || null,
        JSON.stringify(body.metadata || {}),
      ],
    );
    await logInstructionStatus(org, id, null, 'RECEIVED', 'submitted');
    return {
      id,
      status: 'RECEIVED',
      stream_code: stream,
      amount,
      currency_code: body.currency_code || 'NAD',
    };
  }

  @Post('batches/run')
  async runBatch(
    @Body() body: { stream_code?: string; cycle_id?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const stream = body.stream_code || 'EnCr';
    const pool = getPool();
    const batchId = randomUUID();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO namclear_batches (id, org_id, stream_code, status, cycle_id)
         VALUES ($1, $2, $3, 'OPEN', $4)`,
        [batchId, org, stream, body.cycle_id || null],
      );
      await client.query(
        `INSERT INTO namclear_batch_status_log
           (status_log_id, org_id, batch_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, NULL, 'OPEN', 'batch_opened')`,
        [randomUUID(), org, batchId],
      );

      const instructions = await client.query(
        `SELECT id, debtor_participant_code, creditor_participant_code, amount, currency_code
         FROM namclear_clearing_instructions
         WHERE org_id = $1 AND stream_code = $2 AND status = 'RECEIVED' AND deleted_at IS NULL
         FOR UPDATE`,
        [org, stream],
      );

      for (const row of instructions.rows) {
        await client.query(
          `UPDATE namclear_clearing_instructions
           SET status = 'BATCHED', batch_id = $1 WHERE id = $2 AND org_id = $3`,
          [batchId, row.id, org],
        );
        await client.query(
          `INSERT INTO namclear_clearing_instruction_status_log
             (status_log_id, org_id, instruction_id, old_status, new_status, reason)
           VALUES ($1, $2, $3, 'RECEIVED', 'BATCHED', 'batched')`,
          [randomUUID(), org, row.id],
        );
      }

      // Bilateral net: aggregate net between each ordered pair
      const nets = new Map<string, { debtor: string; creditor: string; amount: number; currency: string }>();
      for (const row of instructions.rows) {
        const amt = Number(row.amount);
        const a = row.debtor_participant_code;
        const b = row.creditor_participant_code;
        const currency = row.currency_code || 'NAD';
        const keyForward = `${a}>${b}:${currency}`;
        const keyReverse = `${b}>${a}:${currency}`;
        if (nets.has(keyReverse)) {
          const existing = nets.get(keyReverse)!;
          existing.amount -= amt;
        } else if (nets.has(keyForward)) {
          nets.get(keyForward)!.amount += amt;
        } else {
          nets.set(keyForward, { debtor: a, creditor: b, amount: amt, currency });
        }
      }

      const positions: Array<Record<string, unknown>> = [];
      for (const net of nets.values()) {
        if (Math.abs(net.amount) < 0.005) continue;
        let debtor = net.debtor;
        let creditor = net.creditor;
        let amount = net.amount;
        if (amount < 0) {
          amount = -amount;
          debtor = net.creditor;
          creditor = net.debtor;
        }
        const posId = randomUUID();
        await client.query(
          `INSERT INTO namclear_net_positions
             (id, org_id, batch_id, debtor_participant_code, creditor_participant_code, net_amount, currency_code)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [posId, org, batchId, debtor, creditor, amount.toFixed(2), net.currency],
        );
        positions.push({
          id: posId,
          debtor_participant_code: debtor,
          creditor_participant_code: creditor,
          net_amount: Number(amount.toFixed(2)),
          currency_code: net.currency,
        });
      }

      await client.query(
        `UPDATE namclear_batches SET status = 'NETTED' WHERE id = $1 AND org_id = $2`,
        [batchId, org],
      );
      await client.query(
        `INSERT INTO namclear_batch_status_log
           (status_log_id, org_id, batch_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, 'OPEN', 'NETTED', 'netted')`,
        [randomUUID(), org, batchId],
      );

      for (const row of instructions.rows) {
        await client.query(
          `UPDATE namclear_clearing_instructions SET status = 'CLEARED' WHERE id = $1 AND org_id = $2`,
          [row.id, org],
        );
        await client.query(
          `INSERT INTO namclear_clearing_instruction_status_log
             (status_log_id, org_id, instruction_id, old_status, new_status, reason)
           VALUES ($1, $2, $3, 'BATCHED', 'CLEARED', 'cleared')`,
          [randomUUID(), org, row.id],
        );
      }

      await client.query('COMMIT');

      let nissSettlementId: string | null = null;
      try {
        const r = await serviceFetch(`${UPSTREAM_NISS}/settlements/from-clearing`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': org, 'idempotency-key': `namclear-batch-${batchId}-settle` },
          body: JSON.stringify({
            batch_id: batchId,
            stream_code: stream,
            positions,
            priority_code: 'RETAIL',
          }),
        });
        const data = (await r.json()) as { id?: string; status?: string; error?: string };
        if (r.ok && data.id) {
          nissSettlementId = data.id;
          await pool.query(
            `UPDATE namclear_batches
             SET status = 'SUBMITTED_TO_NISS', niss_settlement_id = $1, closed_at = now()
             WHERE id = $2 AND org_id = $3`,
            [nissSettlementId, batchId, org],
          );
          await logBatchStatus(org, batchId, 'NETTED', 'SUBMITTED_TO_NISS', 'submitted_to_niss');
          if (data.status === 'SETTLED') {
            await pool.query(
              `UPDATE namclear_batches SET status = 'SETTLED' WHERE id = $1 AND org_id = $2`,
              [batchId, org],
            );
            await logBatchStatus(org, batchId, 'SUBMITTED_TO_NISS', 'SETTLED', 'niss_settled');
          }
        } else {
          await pool.query(`UPDATE namclear_batches SET status = 'FAILED' WHERE id = $1 AND org_id = $2`, [
            batchId, org]);
          await logBatchStatus(org, batchId, 'NETTED', 'FAILED', data.error || 'niss_failed');
        }
      } catch (e: unknown) {
        await pool.query(`UPDATE namclear_batches SET status = 'FAILED' WHERE id = $1 AND org_id = $2`, [batchId, org]);
        await logBatchStatus(
          org,
          batchId,
          'NETTED',
          'FAILED',
          e instanceof Error ? e.message : 'niss_unavailable',
        );
      }

      return {
        batch_id: batchId,
        stream_code: stream,
        instruction_count: instructions.rows.length,
        positions,
        niss_settlement_id: nissSettlementId,
      };
    } catch (e: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      return {
        error: 'batch_failed',
        detail: e instanceof Error ? e.message : String(e),
      };
    } finally {
      client.release();
    }
  }

  @Get('batches/:id')
  async getBatch(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, stream_code, status, cycle_id, niss_settlement_id, created_at, closed_at
       FROM namclear_batches WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'batch_not_found' };
    const positions = await getPool().query(
      `SELECT debtor_participant_code, creditor_participant_code, net_amount, currency_code
       FROM namclear_net_positions WHERE batch_id = $1 AND org_id = $2`,
      [id, org],
    );
    return { ...rows[0], positions: positions.rows };
  }

  @Get('net-positions')
  async netPositions(
    @Query('batch_id') batchId: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!batchId) return { error: 'batch_id_required' };
    const { rows } = await getPool().query(
      `SELECT debtor_participant_code, creditor_participant_code, net_amount, currency_code
       FROM namclear_net_positions WHERE batch_id = $1 AND org_id = $2`,
      [batchId, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { batch_id: batchId, positions: rows };
  }

  @Get('cycles/current')
  async currentCycle(@Headers('x-org-id') orgId?: string) {
    try {
      const { rows } = await getPool().query(
        `SELECT id, weekday_code, label, cut_off_at, status
         FROM namclear_settlement_cycles
         WHERE org_id = $1 AND status = 'OPEN' AND deleted_at IS NULL
         ORDER BY cut_off_at ASC LIMIT 1`,
        [orgId || PLATFORM_OPERATOR_ORG_ID],
      );
      return { cycle: rows[0] || null };
    } catch {
      return { cycle: null, note: 'cycles_schema_pending' };
    }
  }

  @Get('cycles')
  async listCycles(@Headers('x-org-id') orgId?: string) {
    try {
      const { rows } = await getPool().query(
        `SELECT id, weekday_code, label, cut_off_at, status, closed_at
         FROM namclear_settlement_cycles
         WHERE org_id = $1 AND deleted_at IS NULL
         ORDER BY cut_off_at ASC`,
        [orgId || PLATFORM_OPERATOR_ORG_ID],
      );
      return {
        cycles: rows,
        note: 'Weekday 12h00 + 16h40; Saturday 13h00 Africa/Windhoek. IPS is always-on.',
      };
    } catch {
      return { cycles: [], note: 'cycles_schema_pending' };
    }
  }

  @Post('cycles/:id/close')
  async closeCycle(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    try {
      const current = await pool.query(
        `SELECT status FROM namclear_settlement_cycles
         WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [id, org],
      );
      if (current.rowCount === 0) return { error: 'cycle_not_found' };
      if (current.rows[0].status !== 'OPEN') {
        return { error: 'invalid_transition', current_status: current.rows[0].status };
      }
      await pool.query(
        `INSERT INTO namclear_settlement_cycle_status_log
           (status_log_id, org_id, cycle_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, 'OPEN', 'CLOSED', $4)`,
        [randomUUID(), org, id, body.reason || 'cut_off_closed'],
      );
      await pool.query(
        `UPDATE namclear_settlement_cycles
         SET status = 'CLOSED', closed_at = now() WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
      return { id, status: 'CLOSED' };
    } catch (e: unknown) {
      return {
        error: 'cycle_close_failed',
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('namclear-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'namclear-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3026, '0.0.0.0');
  console.log('namclear-service listening on 3026');
}
bootstrap();
