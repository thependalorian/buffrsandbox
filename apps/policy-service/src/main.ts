import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { evaluateMicrolending, type MicrolendingRules, type ProductTerms, type RuleResult } from './microlending';
import { evaluateInvestment, evaluateOffer, evaluateOperator, evaluateP2pLoan, evaluateRound, type CrowdfundingRules, type Decision } from './crowdfunding';

/**
 * Policy-as-code evaluations — B11. Owns policy_*.
 * PIS soft-calls POST /evaluations when presenting quotes.
 */
const SERVICE_NAME = 'policy-service';
const PORT = Number(process.env.PORT) || 3033;



async function activeDefinition(policyName: string): Promise<{ policy_version: string; rules: unknown } | null> {
  const { rows } = await getPool().query(
    `SELECT policy_version, rules FROM policy_definitions WHERE org_id = $1 AND policy_name = $2 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [PLATFORM_OPERATOR_ORG_ID, policyName],
  );
  return rows[0] ?? null;
}

async function recordEvaluation(pool: ReturnType<typeof getPool>, orgId: string | undefined, policyName: string, version: string, decision: Decision, results: RuleResult[], terms: unknown, defaultRef: string, note: string) {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO policy_evaluations (id, org_id, policy_name, policy_version, decision_code, reason_codes, subject_ref, metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id, orgId || PLATFORM_OPERATOR_ORG_ID, policyName, version, decision, JSON.stringify(results.filter((r) => r.outcome !== 'PASS').map((r) => `${r.rule}:${r.outcome}`)),
      (terms as { subject_ref?: string } | undefined)?.subject_ref || defaultRef, JSON.stringify({ terms, results })],
  );
  return { id, policy_name: policyName, policy_version: version, decision_code: decision, results, note };
}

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

  /** Crowdfunding Guidelines checks. Each takes the facts as JSON and answers rule by rule; see src/crowdfunding.ts. */
  @Post('crowdfunding/offer-checks')
  offerCheck(@Body() body: Parameters<typeof evaluateOffer>[0] & { subject_ref?: string }, @Headers('x-org-id') orgId?: string) {
    return this.runCrowdfunding('offer', evaluateOffer, body, orgId);
  }

  @Post('crowdfunding/investment-checks')
  investmentCheck(@Body() body: Parameters<typeof evaluateInvestment>[0] & { subject_ref?: string }, @Headers('x-org-id') orgId?: string) {
    return this.runCrowdfunding('investment', evaluateInvestment, body, orgId);
  }

  @Post('crowdfunding/round-checks')
  roundCheck(@Body() body: Parameters<typeof evaluateRound>[0] & { subject_ref?: string }, @Headers('x-org-id') orgId?: string) {
    return this.runCrowdfunding('round', evaluateRound, body, orgId);
  }

  @Post('crowdfunding/operator-checks')
  operatorCheck(@Body() body: Parameters<typeof evaluateOperator>[0] & { subject_ref?: string }, @Headers('x-org-id') orgId?: string) {
    return this.runCrowdfunding('operator', evaluateOperator, body, orgId);
  }

  /** Peer-to-peer loan: the microlending pack plus the sandbox safeguards (consent letter, sandbox disclosure). */
  @Post('p2p/loan-checks')
  async p2pLoanCheck(@Body() body: Parameters<typeof evaluateP2pLoan>[0] & { subject_ref?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const [p2p, ml] = await Promise.all(['namfisa.p2p.sandbox', 'namfisa.microlending.conduct'].map((name) => activeDefinition(name)));
    if (!p2p || !ml) return { error: 'p2p_policy_not_configured' };
    const { results, decision } = evaluateP2pLoan(body || {}, ml.rules as MicrolendingRules, (p2p.rules as { citations: Record<string, string> }).citations);
    return recordEvaluation(pool, orgId, 'namfisa.p2p.sandbox', p2p.policy_version, decision, results, body, 'p2p-loan-check',
      'Advisory check against the Microlending Act 2018, GN 571 and GN 263 of 2018 and the crowdfunding and P2P sandbox safeguards. Not legal advice, not a NAMFISA determination, and never a licence.');
  }

  private async runCrowdfunding<T>(kind: string, evaluate: (terms: T, rules: CrowdfundingRules) => { results: RuleResult[]; decision: Decision }, body: T & { subject_ref?: string }, orgId?: string) {
    const def = await activeDefinition('namfisa.crowdfunding.guidelines');
    if (!def) return { error: 'crowdfunding_policy_not_configured' };
    const { results, decision } = evaluate(body || ({} as T), def.rules as CrowdfundingRules);
    return recordEvaluation(getPool(), orgId, 'namfisa.crowdfunding.guidelines', def.policy_version, decision, results, body, `crowdfunding-${kind}-check`,
      'Advisory check against the NAMFISA Crowdfunding Guidelines (effective 28 November 2025). Not legal advice, not a NAMFISA determination, and never a licence.');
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

const logger = createLogger('policy-service');

async function bootstrap() {
  enforceBootGuard('policy-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'policy-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
