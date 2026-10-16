import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * IPS — domestic Instant Payment System (24/7 irrevocable push).
 * Owns ips_*. Not Namclear ACH. Settles via niss-service T+0.
 * Optional CoP via cop-service. Sandbox — not a named live IPS operator.
 */
const SERVICE_NAME = 'ips-service';
const UPSTREAM_NISS = process.env.UPSTREAM_NISS || 'http://127.0.0.1:3027';
const UPSTREAM_COP = process.env.UPSTREAM_COP || 'http://127.0.0.1:3025';


async function logStatus(
  orgId: string,
  paymentId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO ips_payment_instruction_status_log
       (status_log_id, org_id, payment_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, paymentId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: 3029,
      role: 'INSTANT_PAYMENTS',
      availability: '24/7',
    };
  }

  @Post('payments')
  async createPayment(
    @Body()
    body: {
      debtor_participant_code: string;
      creditor_participant_code: string;
      amount: number;
      currency_code?: string;
      use_case_code?: string;
      payee_name?: string;
      payment_order_id?: string;
      account_id?: string;
      run_cop?: boolean;
      authorization?: string;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('authorization') auth?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const amount = Number(body.amount);
    const useCase = body.use_case_code || 'P2P';
    if (!['P2P', 'P2B'].includes(useCase)) {
      return { error: 'unsupported_use_case', supported: ['P2P', 'P2B'] };
    }
    if (
      !body.debtor_participant_code ||
      !body.creditor_participant_code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return { error: 'invalid_ips_payment' };
    }

    let copResult: string | null = null;
    if (body.run_cop && body.payee_name && body.account_id && (auth || body.authorization)) {
      try {
        const r = await serviceFetch(`${UPSTREAM_COP}/verifications`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: auth || body.authorization || '',
          },
          body: JSON.stringify({
            account_id: body.account_id,
            payee_name: body.payee_name,
          }),
        });
        const data = (await r.json()) as { result?: string };
        copResult = data.result || null;
      } catch {
        copResult = 'UPSTREAM_UNAVAILABLE';
      }
    }

    const id = randomUUID();
    await getPool().query(
      `INSERT INTO ips_payment_instructions
         (id, org_id, debtor_participant_code, creditor_participant_code, amount, currency_code,
          use_case_code, status, payment_order_id, payee_name, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'RECEIVED', $8, $9, $10)`,
      [
        id,
        org,
        body.debtor_participant_code,
        body.creditor_participant_code,
        amount,
        body.currency_code || 'NAD',
        useCase,
        body.payment_order_id || null,
        body.payee_name || null,
        JSON.stringify({ cop_result: copResult }),
      ],
    );
    await logStatus(org, id, null, 'RECEIVED', 'ips_received');

    // Auto-confirm + settle T+0 (sandbox happy path)
    await getPool().query(
      `UPDATE ips_payment_instructions SET status = 'CONFIRMED' WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'RECEIVED', 'CONFIRMED', 'auto_confirm');
    await getPool().query(
      `INSERT INTO ips_confirmations (id, org_id, payment_id, cop_result, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), org, id, copResult, JSON.stringify({})],
    );

    await getPool().query(
      `UPDATE ips_payment_instructions SET status = 'SETTLEMENT_SUBMITTED' WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'CONFIRMED', 'SETTLEMENT_SUBMITTED', 'submit_niss');

    let nissId: string | null = null;
    let nissStatus = 'FAILED';
    try {
      const r = await serviceFetch(`${UPSTREAM_NISS}/settlements/rtgs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': org },
        body: JSON.stringify({
          debtor_participant_code: body.debtor_participant_code,
          creditor_participant_code: body.creditor_participant_code,
          amount,
          currency_code: body.currency_code || 'NAD',
          description: `IPS ${id}`,
        }),
      });
      const data = (await r.json()) as { id?: string; status?: string };
      if (r.ok && data.id) {
        nissId = data.id;
        nissStatus = data.status || 'SETTLED';
      }
    } catch {
      nissStatus = 'FAILED';
    }

    const finalStatus = nissStatus === 'SETTLED' ? 'SETTLED' : 'FAILED';
    await getPool().query(
      `UPDATE ips_payment_instructions
       SET status = $1, niss_settlement_id = $2 WHERE id = $3 AND org_id = $4`,
      [finalStatus, nissId, id, org],
    );
    await logStatus(org, id, 'SETTLEMENT_SUBMITTED', finalStatus, 'niss_result');

    return {
      id,
      status: finalStatus,
      amount,
      currency_code: body.currency_code || 'NAD',
      use_case_code: useCase,
      cop_result: copResult,
      niss_settlement_id: nissId,
      irrevocable: true,
    };
  }

  @Get('payments/:id')
  async getPayment(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, debtor_participant_code, creditor_participant_code, amount, currency_code,
              use_case_code, status, payment_order_id, niss_settlement_id, payee_name, metadata, created_at
       FROM ips_payment_instructions
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'payment_not_found' };
    return rows[0];
  }

  @Post('payments/:id/confirm')
  async confirm(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, status FROM ips_payment_instructions
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'payment_not_found' };
    if (rows[0].status !== 'RECEIVED') {
      return { error: 'invalid_status', status: rows[0].status };
    }
    await getPool().query(
      `UPDATE ips_payment_instructions SET status = 'CONFIRMED' WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'RECEIVED', 'CONFIRMED', 'manual_confirm');
    await getPool().query(
      `INSERT INTO ips_confirmations (id, org_id, payment_id, metadata)
       VALUES ($1, $2, $3, '{}'::jsonb)`,
      [randomUUID(), org, id],
    );
    return { id, status: 'CONFIRMED' };
  }

  @Get('compliance/summary')
  async complianceSummary(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT count(*)::int AS n FROM ips_payment_instructions
       WHERE org_id = $1 AND status = 'SETTLED' AND deleted_at IS NULL`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return {
      service: SERVICE_NAME,
      settled_count: rows[0]?.n || 0,
      siips_dimensions_documented: ['availability', 'economics', 'interoperability', 'trust'],
      auto_licence: false,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('ips-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'ips-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3029, '0.0.0.0');
  console.log('ips-service listening on 3029');
}
bootstrap();
