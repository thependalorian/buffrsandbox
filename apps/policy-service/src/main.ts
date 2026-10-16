import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { evaluateMicrolending, type MicrolendingRules, type ProductTerms } from './microlending';

/**
 * Policy-as-code evaluations — B11. Owns policy_*.
 * PIS soft-calls POST /evaluations when presenting quotes.
 */
const SERVICE_NAME = 'policy-service';
const PORT = Number(process.env.PORT) || 3033;


@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, role: 'POLICY_AS_CODE' };
  }

  @Get('definitions')
  async listDefinitions(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, policy_name, policy_version, family_code, status, rules, created_at
       FROM policy_definitions
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY policy_name, policy_version DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { definitions: rows };
  }

  @Post('evaluations')
  async evaluate(
    @Body()
    body: {
      policy_name?: string;
      policy_version?: string;
      decision_code?: string;
      reason_codes?: string[];
      subject_ref: string;
      transaction_ref?: string;
      quote_id?: string;
      payment_order_id?: string;
      amount?: number;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body.subject_ref) return { error: 'subject_ref_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const policyName = body.policy_name || 'sandbox.default.limits';
    const policyVersion = body.policy_version || '2026.08.1';

    const def = await pool.query(
      `SELECT id, rules FROM policy_definitions
       WHERE org_id = $1 AND policy_name = $2 AND policy_version = $3
         AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [org, policyName, policyVersion],
    );

    let decision = body.decision_code || 'ALLOW';
    const reasonCodes = [...(body.reason_codes || [])];
    if (def.rows.length > 0 && body.amount != null) {
      const rules = (def.rows[0].rules || {}) as { per_txn_max?: string };
      const max = Number(rules.per_txn_max || 50000);
      if (Number(body.amount) > max) {
        decision = 'DENY';
        reasonCodes.push('PER_TXN_MAX_EXCEEDED');
      }
    }
    if (!body.decision_code && reasonCodes.length === 0) {
      reasonCodes.push('SANDBOX_DEFAULT_ALLOW');
    }

    const id = randomUUID();
    await pool.query(
      `INSERT INTO policy_evaluations
         (id, org_id, policy_name, policy_version, decision_code, reason_codes,
          subject_ref, transaction_ref, quote_id, payment_order_id, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        id,
        org,
        policyName,
        policyVersion,
        decision,
        JSON.stringify(reasonCodes),
        body.subject_ref,
        body.transaction_ref || null,
        body.quote_id || null,
        body.payment_order_id || null,
        JSON.stringify({ amount: body.amount ?? null, currency_code: body.currency_code || 'NAD' }),
      ],
    );
    return {
      id,
      decision_code: decision,
      policy_name: policyName,
      policy_version: policyVersion,
      reason_codes: reasonCodes,
    };
  }

  /** Microlending conduct check (RegTech, advisory). Rules and citations come from the
   *  policy_definitions row (0079); the evaluator is pure (src/microlending.ts). */
  @Post('microlending/product-checks')
  async microlendingCheck(
    @Body() body: ProductTerms & { subject_ref?: string; policy_version?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const policyName = 'namfisa.microlending.conduct';
    const def = await pool.query(
      `SELECT policy_version, rules FROM policy_definitions
       WHERE org_id = $1 AND policy_name = $2 AND status = 'ACTIVE' AND deleted_at IS NULL
         ${body?.policy_version ? 'AND policy_version = $3' : ''}
       ORDER BY created_at DESC LIMIT 1`,
      body?.policy_version ? [PLATFORM_OPERATOR_ORG_ID, policyName, body.policy_version] : [PLATFORM_OPERATOR_ORG_ID, policyName],
    );
    if (def.rows.length === 0) return { error: 'microlending_policy_not_configured' };
    const { results, decision } = evaluateMicrolending(body || {}, def.rows[0].rules as MicrolendingRules);
    const id = randomUUID();
    await pool.query(
      `INSERT INTO policy_evaluations
         (id, org_id, policy_name, policy_version, decision_code, reason_codes, subject_ref, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        org,
        policyName,
        def.rows[0].policy_version,
        decision,
        JSON.stringify(results.filter((r) => r.outcome !== 'PASS').map((r) => `${r.rule}:${r.outcome}`)),
        body?.subject_ref || 'microlending-product-check',
        JSON.stringify({ terms: body, results }),
      ],
    );
    return {
      id,
      policy_name: policyName,
      policy_version: def.rows[0].policy_version,
      decision_code: decision,
      results,
      note: 'Advisory conduct check against the Microlending Act 2018, GN 571 and GN 263 of 2018. Not legal advice, not a NAMFISA determination, and never a licence.',
    };
  }

  @Get('evaluations/:id')
  async getEvaluation(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT * FROM policy_evaluations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'evaluation_not_found' };
    return rows[0];
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('policy-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
