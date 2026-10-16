import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Dispute / refund / chargeback lifecycle — B6. Owns dispute_*. Distinct from risk_cases.
 */
const SERVICE_NAME = 'dispute-service';
const PORT = Number(process.env.PORT) || 3032;

const TRANSITIONS: Record<string, string[]> = {
  INTAKE: ['EVIDENCE', 'REJECTED'],
  EVIDENCE: ['REVIEW', 'REJECTED'],
  REVIEW: ['DECISION', 'REJECTED'],
  DECISION: ['ADJUSTED', 'CLOSED', 'REJECTED'],
  ADJUSTED: ['CLOSED'],
  CLOSED: [],
  REJECTED: [],
};


@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'DISPUTES' };
  }

  @Post('cases')
  async createCase(
    @Body()
    body: {
      dispute_type_code: string;
      reason_code?: string;
      payment_order_id?: string;
      transaction_ref?: string;
      amount?: number;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const types = ['REFUND', 'CHARGEBACK', 'SERVICE_ISSUE'];
    if (!body.dispute_type_code || !types.includes(body.dispute_type_code)) {
      return { error: 'invalid_dispute_type_code', allowed: types };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const slaHours =
      body.dispute_type_code === 'REFUND' ? 48 : body.dispute_type_code === 'CHARGEBACK' ? 72 : 96;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO dispute_cases
         (id, org_id, dispute_type_code, status, reason_code, payment_order_id,
          transaction_ref, amount, currency_code, sla_due_at, customer_communication_state)
       VALUES ($1,$2,$3,'INTAKE',$4,$5,$6,$7,$8,$9,'ACK_PENDING')`,
      [
        id,
        org,
        body.dispute_type_code,
        body.reason_code || 'OTHER',
        body.payment_order_id || null,
        body.transaction_ref || null,
        body.amount ?? null,
        body.currency_code || 'NAD',
        new Date(Date.now() + slaHours * 3600 * 1000).toISOString(),
      ],
    );
    await getPool().query(
      `INSERT INTO dispute_case_status_log
         (status_log_id, org_id, case_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'INTAKE','created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'INTAKE', sla_hours: slaHours };
  }

  @Get('cases')
  async listCases(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = status
      ? await getPool().query(
          `SELECT id, dispute_type_code, status, reason_code, amount, currency_code, sla_due_at, created_at
           FROM dispute_cases WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
          [org, status],
        )
      : await getPool().query(
          `SELECT id, dispute_type_code, status, reason_code, amount, currency_code, sla_due_at, created_at
           FROM dispute_cases WHERE org_id = $1 AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 100`,
          [org],
        );
    return { cases: rows };
  }

  @Get('cases/:id')
  async getCase(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM dispute_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'case_not_found' };
    const evidence = await getPool().query(
      `SELECT id, item_type, reference_uri, summary, created_at
       FROM dispute_evidence_items WHERE case_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    return { case: rows[0], evidence: evidence.rows };
  }

  @Post('cases/:id/evidence')
  async addEvidence(
    @Param('id') id: string,
    @Body() body: { item_type: string; reference_uri?: string; summary?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.item_type) return { error: 'item_type_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const exists = await getPool().query(
      `SELECT id FROM dispute_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (exists.rowCount === 0) return { error: 'case_not_found' };
    const evidenceId = randomUUID();
    await getPool().query(
      `INSERT INTO dispute_evidence_items
         (id, org_id, case_id, item_type, reference_uri, summary)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [evidenceId, org, id, body.item_type, body.reference_uri || null, body.summary || null],
    );
    return { id: evidenceId, case_id: id };
  }

  @Post('cases/:id/transition')
  async transition(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string; outcome_code?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status FROM dispute_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'case_not_found' };
    const from = String(current.rows[0].status);
    const allowed = TRANSITIONS[from] || [];
    if (!body.status || !allowed.includes(body.status)) {
      return { error: 'invalid_transition', from, allowed };
    }
    await pool.query(
      `INSERT INTO dispute_case_status_log
         (status_log_id, org_id, case_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [randomUUID(), org, id, from, body.status, body.reason || 'transition'],
    );
    const closed = body.status === 'CLOSED' || body.status === 'REJECTED' ? ', closed_at = now()' : '';
    await pool.query(
      `UPDATE dispute_cases
       SET status = $1, outcome_code = COALESCE($2, outcome_code), updated_at = now()${closed}
       WHERE id = $3 AND org_id = $4`,
      [body.status, body.outcome_code || null, id, org],
    );
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('dispute-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'dispute-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
