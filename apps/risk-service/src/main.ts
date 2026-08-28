import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Fraud / AML case engine — B5. Owns risk_*. Wiebe: AML and FRAUD share risk_cases via case_type_code.
 */
const SERVICE_NAME = 'risk-service';
const PORT = 3031;


@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'RISK_CASES' };
  }

  @Post('alerts')
  async createAlert(
    @Body()
    body: {
      case_type_code: string;
      vector_code?: string;
      action_code?: string;
      risk_score?: number;
      transaction_ref?: string;
      account_id?: string;
      payment_order_id?: string;
      rule_hits?: unknown[];
      create_case?: boolean;
      priority_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.case_type_code || !['FRAUD', 'AML'].includes(body.case_type_code)) {
      return { error: 'case_type_code_must_be_FRAUD_or_AML' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const alertId = randomUUID();
    const action = body.action_code || (body.create_case ? 'CASE_CREATE' : 'MONITOR');
    await getPool().query(
      `INSERT INTO risk_alerts
         (id, org_id, case_type_code, vector_code, action_code, risk_score,
          transaction_ref, account_id, payment_order_id, rule_hits)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        alertId,
        org,
        body.case_type_code,
        body.vector_code || 'OTHER',
        action,
        body.risk_score ?? null,
        body.transaction_ref || null,
        body.account_id || null,
        body.payment_order_id || null,
        JSON.stringify(body.rule_hits || []),
      ],
    );

    let caseId: string | null = null;
    if (action === 'CASE_CREATE' || body.create_case) {
      caseId = randomUUID();
      const priority = body.priority_code || 'P2';
      const slaHours = priority === 'P1' ? 4 : priority === 'P3' ? 72 : 24;
      const slaDue = new Date(Date.now() + slaHours * 3600 * 1000);
      await getPool().query(
        `INSERT INTO risk_cases
           (id, org_id, case_type_code, status, priority_code, source_alert_id, queue_code, sla_due_at)
         VALUES ($1,$2,$3,'OPEN',$4,$5,$6,$7)`,
        [
          caseId,
          org,
          body.case_type_code,
          priority,
          alertId,
          `${body.case_type_code.toLowerCase()}_ops`,
          slaDue.toISOString(),
        ],
      );
      await getPool().query(
        `INSERT INTO risk_case_status_log
           (status_log_id, org_id, case_id, old_status, new_status, reason)
         VALUES ($1,$2,$3,NULL,'OPEN','from_alert')`,
        [randomUUID(), org, caseId],
      );
    }

    return { alert_id: alertId, action_code: action, case_id: caseId };
  }

  @Get('cases')
  async listCases(
    @Query('status') status?: string,
    @Query('case_type_code') caseType?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const clauses = ['org_id = $1', 'deleted_at IS NULL'];
    const params: string[] = [org];
    if (status) {
      params.push(status);
      clauses.push(`status = $${params.length}`);
    }
    if (caseType) {
      params.push(caseType);
      clauses.push(`case_type_code = $${params.length}`);
    }
    const { rows } = await getPool().query(
      `SELECT id, case_type_code, status, priority_code, queue_code, sla_due_at, created_at
       FROM risk_cases WHERE ${clauses.join(' AND ')}
       ORDER BY created_at DESC LIMIT 100`,
      params,
    );
    return { cases: rows };
  }

  @Get('cases/:id')
  async getCase(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM risk_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'case_not_found' };
    const log = await getPool().query(
      `SELECT old_status, new_status, reason, changed_at
       FROM risk_case_status_log WHERE case_id = $1 AND org_id = $2 ORDER BY changed_at`,
      [id, org],
    );
    return { case: rows[0], status_log: log.rows };
  }

  @Post('cases/:id/transition')
  async transition(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string; disposition_code?: string; disposition_rationale?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const allowed = ['OPEN', 'IN_REVIEW', 'ESCALATED', 'CLOSED', 'FALSE_POSITIVE'];
    if (!body.status || !allowed.includes(body.status)) {
      return { error: 'invalid_status', allowed };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const current = await pool.query(
      `SELECT status FROM risk_cases WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'case_not_found' };
    const from = current.rows[0].status;
    await pool.query(
      `INSERT INTO risk_case_status_log
         (status_log_id, org_id, case_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [randomUUID(), org, id, from, body.status, body.reason || 'transition'],
    );
    const closed =
      body.status === 'CLOSED' || body.status === 'FALSE_POSITIVE' ? ', closed_at = now()' : '';
    await pool.query(
      `UPDATE risk_cases
       SET status = $1, disposition_code = COALESCE($2, disposition_code),
           disposition_rationale = COALESCE($3, disposition_rationale),
           updated_at = now()${closed}
       WHERE id = $4`,
      [body.status, body.disposition_code || null, body.disposition_rationale || null, id],
    );
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors();
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
