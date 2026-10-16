import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * SADC-RTGS regional settlement + PSDIR-10 TCIB roadmap.
 * Owns sadc_rtgs_*. Sandbox clock via SANDBOX_CLOCK_ISO (optional).
 */
const SERVICE_NAME = 'sadc-rtgs-service';
const TCIB_MANDATORY_FROM = new Date('2027-04-01T00:00:00Z');

function sandboxNow(): Date {
  if (process.env.SANDBOX_CLOCK_ISO) {
    const d = new Date(process.env.SANDBOX_CLOCK_ISO);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}


@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: 3028,
      role: 'REGIONAL_RTGS',
      sandbox_clock: sandboxNow().toISOString(),
    };
  }

  @Post('payments')
  async payments(
    @Body()
    body: {
      debtor_participant_code: string;
      creditor_participant_code: string;
      amount: number;
      currency_code?: string;
      cma_low_value?: boolean;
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
      return { error: 'invalid_sadc_payment' };
    }

    const cmaLv = Boolean(body.cma_low_value);
    const now = sandboxNow();
    let corridor = 'SADC_RTGS';
    let status = 'RECEIVED';

    if (cmaLv && now >= TCIB_MANDATORY_FROM) {
      corridor = 'TCIB';
      // Still accept on TCIB path in sandbox; reject pure SADC-RTGS for CMA LV
      status = 'SETTLED';
    } else if (cmaLv && now >= new Date('2027-03-31T00:00:00Z') && now < TCIB_MANDATORY_FROM) {
      status = 'TCIB_REQUIRED';
    } else {
      status = 'SETTLED';
    }

    const id = randomUUID();
    await getPool().query(
      `INSERT INTO sadc_rtgs_settlements
         (id, org_id, debtor_participant_code, creditor_participant_code, amount, currency_code,
          status, corridor_code, cma_low_value, metadata, settled_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        org,
        body.debtor_participant_code,
        body.creditor_participant_code,
        amount,
        body.currency_code || 'NAD',
        status,
        corridor,
        cmaLv,
        JSON.stringify({ description: body.description || null, psdir: 'PSDIR-10' }),
        status === 'SETTLED' ? new Date() : null,
      ],
    );
    await getPool().query(
      `INSERT INTO sadc_rtgs_settlement_status_log
         (status_log_id, org_id, settlement_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, $4, 'created')`,
      [randomUUID(), org, id, status],
    );
    await getPool().query(
      `INSERT INTO sadc_rtgs_messages (id, org_id, settlement_id, direction, payload)
       VALUES ($1, $2, $3, 'IN', $4)`,
      [randomUUID(), org, id, JSON.stringify(body)],
    );

    return {
      id,
      status,
      corridor_code: corridor,
      cma_low_value: cmaLv,
      amount,
      currency_code: body.currency_code || 'NAD',
      sandbox_clock: now.toISOString(),
    };
  }

  @Get('settlements/:id')
  async getSettlement(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, debtor_participant_code, creditor_participant_code, amount, currency_code,
              status, corridor_code, cma_low_value, created_at, settled_at, metadata
       FROM sadc_rtgs_settlements
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'settlement_not_found' };
    return rows[0];
  }

  @Get('roadmap')
  roadmap() {
    return {
      psdir: 'PSDIR-10',
      cease_sadc_rtgs_cma_lv_by: '2027-03-31',
      tcib_mandatory_from: '2027-04-01',
      sandbox_clock: sandboxNow().toISOString(),
      fidelity: 'sandbox_roadmap',
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('sadc-rtgs-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'sadc-rtgs-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3028, '0.0.0.0');
  console.log('sadc-rtgs-service listening on 3028');
}
bootstrap();
