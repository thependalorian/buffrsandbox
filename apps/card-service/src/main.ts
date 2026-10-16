import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Card rail — B3 / PSD-4 conduct (sandbox). Owns card_*.
 * Not Namclear ACH, not IPS. No PAN storage — token_ref only.
 * Jurisdiction classifier + CNP challenge path per masterclass §76.
 */
const SERVICE_NAME = 'card-service';
const PORT = Number(process.env.PORT) || 3034;
const UPSTREAM_RISK = process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031';
const UPSTREAM_POLICY = process.env.UPSTREAM_POLICY || 'http://127.0.0.1:3033';
const POLICY_FAIL_CLOSED = process.env.POLICY_FAIL_CLOSED === 'true';


async function logStatus(
  orgId: string,
  authorizationId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO card_authorization_status_log
       (status_log_id, org_id, authorization_id, old_status, new_status, reason)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), orgId, authorizationId, oldStatus, newStatus, reason],
  );
}

function classifyJurisdiction(input: {
  merchant_country?: string;
  issuer_participant_code?: string;
  force_cross_border?: boolean;
}): string {
  if (input.force_cross_border) return 'CROSS_BORDER';
  const country = (input.merchant_country || 'NA').toUpperCase();
  return country === 'NA' ? 'DOMESTIC' : 'CROSS_BORDER';
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      role: 'CARD_RAIL',
      psd: 'PSD-4',
      note: 'Sandbox stand-in — not a scheme membership or BoN licence',
    };
  }

  @Post('authorizations')
  async authorize(
    @Body()
    body: {
      amount: number;
      currency_code?: string;
      token_ref: string;
      presentment_code?: string;
      merchant_ref?: string;
      merchant_country?: string;
      issuer_participant_code?: string;
      acquirer_participant_code?: string;
      payment_order_id?: string;
      force_cross_border?: boolean;
      risk_score?: number;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const amount = Number(body.amount);
    if (!body.token_ref || !Number.isFinite(amount) || amount <= 0) {
      return { error: 'token_ref_and_positive_amount_required' };
    }
    const presentment = body.presentment_code || 'CNP';
    if (!['CP', 'CNP'].includes(presentment)) {
      return { error: 'invalid_presentment_code', allowed: ['CP', 'CNP'] };
    }

    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const jurisdiction = classifyJurisdiction(body);
    const id = randomUUID();
    const pool = getPool();

    await pool.query(
      `INSERT INTO card_authorizations
         (id, org_id, presentment_code, jurisdiction_code, status, amount, currency_code,
          token_ref, merchant_ref, merchant_country, issuer_participant_code,
          acquirer_participant_code, payment_order_id, challenge_required)
       VALUES ($1,$2,$3,$4,'RECEIVED',$5,$6,$7,$8,$9,$10,$11,$12,false)`,
      [
        id,
        org,
        presentment,
        jurisdiction,
        amount.toFixed(2),
        body.currency_code || 'NAD',
        body.token_ref,
        body.merchant_ref || null,
        (body.merchant_country || 'NA').toUpperCase(),
        body.issuer_participant_code || null,
        body.acquirer_participant_code || null,
        body.payment_order_id || null,
      ],
    );
    await logStatus(org, id, null, 'RECEIVED', 'authorization_received');

    await pool.query(
      `UPDATE card_authorizations SET status = 'CLASSIFIED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'RECEIVED', 'CLASSIFIED', `jurisdiction_${jurisdiction}`);

    // Domestic-classified must not silently fall back to prohibited international paths.
    if (jurisdiction === 'DOMESTIC' && body.force_cross_border) {
      await pool.query(
        `UPDATE card_authorizations
         SET status = 'DECLINED', decline_reason_code = 'POLICY_ROUTE', updated_at = now()
         WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
      await logStatus(org, id, 'CLASSIFIED', 'DECLINED', 'POLICY_ROUTE');
      return {
        id,
        status: 'DECLINED',
        presentment_code: presentment,
        jurisdiction_code: jurisdiction,
        decline_reason_code: 'POLICY_ROUTE',
      };
    }

    let riskAlertId: string | null = null;
    let challenge = presentment === 'CNP' && (body.risk_score ?? 0.35) >= 0.5;
    if (presentment === 'CNP') {
      try {
        const rr = await serviceFetch(`${UPSTREAM_RISK}/alerts`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': org },
          body: JSON.stringify({
            case_type_code: 'FRAUD',
            vector_code: 'CNP',
            action_code: challenge ? 'STEP_UP_REQUIRED' : 'MONITOR',
            risk_score: body.risk_score ?? 0.35,
            payment_order_id: body.payment_order_id || null,
            rule_hits: ['card_cnp_pre_screen'],
          }),
        });
        if (rr.ok) {
          const data = (await rr.json()) as { alert_id?: string; action_code?: string };
          riskAlertId = data.alert_id || null;
          if (data.action_code === 'BLOCK') {
            await pool.query(
              `UPDATE card_authorizations
               SET status = 'DECLINED', decline_reason_code = 'RISK_BLOCK',
                   risk_alert_id = $2, updated_at = now()
               WHERE id = $1 AND org_id = $3`,
              [id, riskAlertId, org],
            );
            await logStatus(org, id, 'CLASSIFIED', 'DECLINED', 'RISK_BLOCK');
            return {
              id,
              status: 'DECLINED',
              presentment_code: presentment,
              jurisdiction_code: jurisdiction,
              decline_reason_code: 'RISK_BLOCK',
              risk_alert_id: riskAlertId,
            };
          }
          if (data.action_code === 'STEP_UP_REQUIRED') challenge = true;
        }
      } catch {
        // Risk optional during rollout
      }
    }

    let policyEvaluationId: string | null = null;
    try {
      const pr = await serviceFetch(`${UPSTREAM_POLICY}/evaluations`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': org },
        body: JSON.stringify({
          policy_name: 'sandbox.default.limits',
          policy_version: '2026.08.1',
          subject_ref: body.token_ref,
          amount,
          currency_code: body.currency_code || 'NAD',
          payment_order_id: body.payment_order_id || null,
        }),
      });
      if (!pr.ok) {
        if (POLICY_FAIL_CLOSED) {
          await pool.query(
            `UPDATE card_authorizations
             SET status = 'DECLINED', decline_reason_code = 'POLICY_UNAVAILABLE',
                 updated_at = now()
             WHERE id = $1 AND org_id = $2`,
            [id, org],
          );
          await logStatus(org, id, 'CLASSIFIED', 'DECLINED', 'POLICY_FAIL_CLOSED');
          return {
            id,
            status: 'DECLINED',
            presentment_code: presentment,
            jurisdiction_code: jurisdiction,
            decline_reason_code: 'POLICY_UNAVAILABLE',
            note: 'POLICY_FAIL_CLOSED=true',
          };
        }
      } else {
        const pdata = (await pr.json()) as { id?: string; decision_code?: string };
        policyEvaluationId = pdata.id || null;
        if (pdata.decision_code === 'DENY') {
          await pool.query(
            `UPDATE card_authorizations
             SET status = 'DECLINED', decline_reason_code = 'LIMITS',
                 policy_evaluation_id = $2, updated_at = now()
             WHERE id = $1 AND org_id = $3`,
            [id, policyEvaluationId, org],
          );
          await logStatus(org, id, 'CLASSIFIED', 'DECLINED', 'LIMITS');
          return {
            id,
            status: 'DECLINED',
            presentment_code: presentment,
            jurisdiction_code: jurisdiction,
            decline_reason_code: 'LIMITS',
            policy_evaluation_id: policyEvaluationId,
          };
        }
        if (pdata.decision_code === 'CHALLENGE') challenge = true;
      }
    } catch {
      if (POLICY_FAIL_CLOSED) {
        await pool.query(
          `UPDATE card_authorizations
           SET status = 'DECLINED', decline_reason_code = 'POLICY_UNAVAILABLE',
               updated_at = now()
           WHERE id = $1 AND org_id = $2`,
          [id, org],
        );
        await logStatus(org, id, 'CLASSIFIED', 'DECLINED', 'POLICY_FAIL_CLOSED');
        return {
          id,
          status: 'DECLINED',
          presentment_code: presentment,
          jurisdiction_code: jurisdiction,
          decline_reason_code: 'POLICY_UNAVAILABLE',
          note: 'POLICY_FAIL_CLOSED=true',
        };
      }
    }

    if (challenge) {
      await pool.query(
        `UPDATE card_authorizations
         SET status = 'CHALLENGED', challenge_required = true,
             risk_alert_id = $2, policy_evaluation_id = $3, updated_at = now()
         WHERE id = $1 AND org_id = $4`,
        [id, riskAlertId, policyEvaluationId, org],
      );
      await logStatus(org, id, 'CLASSIFIED', 'CHALLENGED', 'cnp_or_policy_step_up');
      return {
        id,
        status: 'CHALLENGED',
        presentment_code: presentment,
        jurisdiction_code: jurisdiction,
        challenge_required: true,
        risk_alert_id: riskAlertId,
        policy_evaluation_id: policyEvaluationId,
        note: 'Complete challenge then POST /authorizations/:id/approve',
      };
    }

    await pool.query(
      `UPDATE card_authorizations
       SET status = 'APPROVED', risk_alert_id = $2, policy_evaluation_id = $3, updated_at = now()
       WHERE id = $1 AND org_id = $4`,
      [id, riskAlertId, policyEvaluationId, org],
    );
    await logStatus(org, id, 'CLASSIFIED', 'APPROVED', 'authorized');
    return {
      id,
      status: 'APPROVED',
      presentment_code: presentment,
      jurisdiction_code: jurisdiction,
      amount,
      currency_code: body.currency_code || 'NAD',
      risk_alert_id: riskAlertId,
      policy_evaluation_id: policyEvaluationId,
    };
  }

  @Post('authorizations/:id/approve')
  async approveAfterChallenge(
    @Param('id') id: string,
    @Body() body: { challenge_passed?: boolean },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT status FROM card_authorizations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'authorization_not_found' };
    if (rows[0].status !== 'CHALLENGED') {
      return { error: 'invalid_transition', current_status: rows[0].status };
    }
    if (body.challenge_passed === false) {
      await pool.query(
        `UPDATE card_authorizations
         SET status = 'DECLINED', decline_reason_code = 'RISK_BLOCK', updated_at = now()
         WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
      await logStatus(org, id, 'CHALLENGED', 'DECLINED', 'challenge_failed');
      return { id, status: 'DECLINED', decline_reason_code: 'RISK_BLOCK' };
    }
    await pool.query(
      `UPDATE card_authorizations SET status = 'APPROVED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'CHALLENGED', 'APPROVED', 'challenge_passed');
    return { id, status: 'APPROVED' };
  }

  @Post('authorizations/:id/capture')
  async capture(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT status FROM card_authorizations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'authorization_not_found' };
    if (rows[0].status !== 'APPROVED') {
      return { error: 'invalid_transition', current_status: rows[0].status, expected: 'APPROVED' };
    }
    await pool.query(
      `UPDATE card_authorizations SET status = 'CAPTURED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, 'APPROVED', 'CAPTURED', 'capture');
    return { id, status: 'CAPTURED', note: 'Sandbox capture stub — not scheme clearing' };
  }

  @Post('authorizations/:id/reverse')
  async reverse(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT status FROM card_authorizations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'authorization_not_found' };
    const from = String(rows[0].status);
    if (!['APPROVED', 'CAPTURED', 'CHALLENGED'].includes(from)) {
      return { error: 'invalid_transition', current_status: from };
    }
    await pool.query(
      `UPDATE card_authorizations SET status = 'REVERSED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, from, 'REVERSED', 'reverse');
    return { id, status: 'REVERSED' };
  }

  @Get('authorizations/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM card_authorizations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'authorization_not_found' };
    return rows[0];
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('card-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'card-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
