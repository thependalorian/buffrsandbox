import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * Channel playbooks — B8 / masterclass §§80–84. Owns channel_*.
 * Policy intent matches PIS; interaction lifecycle is channel-specific.
 * Do not fold USSD/agent into pis-service.
 */
const SERVICE_NAME = 'channel-service';
const PORT = Number(process.env.PORT) || 3036;
const UPSTREAM_POLICY = process.env.UPSTREAM_POLICY || 'http://127.0.0.1:3033';
const UPSTREAM_RISK = process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031';
const CHANNELS = ['MOBILE', 'WEB', 'USSD', 'AGENT', 'API'] as const;
const TTL_MS: Record<string, number> = {
  USSD: 3 * 60 * 1000,
  AGENT: 30 * 60 * 1000,
  MOBILE: 20 * 60 * 1000,
  WEB: 20 * 60 * 1000,
  API: 15 * 60 * 1000,
};


function refCode(): string {
  return `CH${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

async function logStatus(
  orgId: string,
  sessionId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO channel_session_status_log
       (status_log_id, org_id, session_id, old_status, new_status, reason)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), orgId, sessionId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      role: 'CHANNEL_PLAYBOOKS',
      channels: CHANNELS,
      note: 'Policy-consistent, interaction-adaptive — not a PIS fork',
    };
  }

  @Post('sessions')
  async openSession(
    @Body()
    body: {
      channel_code: string;
      customer_ref?: string;
      agent_ref?: string;
      terminal_ref?: string;
      quote_id?: string;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const channel = String(body.channel_code || '').toUpperCase();
    if (!CHANNELS.includes(channel as (typeof CHANNELS)[number])) {
      return { error: 'invalid_channel_code', allowed: CHANNELS };
    }
    if (channel === 'AGENT' && !body.agent_ref) {
      return { error: 'agent_ref_required_for_agent_channel' };
    }
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const reference = refCode();
    const expires = new Date(Date.now() + (TTL_MS[channel] || TTL_MS.API));

    await getPool().query(
      `INSERT INTO channel_sessions
         (id, org_id, channel_code, status, customer_ref, agent_ref, terminal_ref,
          quote_id, reference_code, expires_at)
       VALUES ($1,$2,$3,'OPEN',$4,$5,$6,$7,$8,$9)`,
      [
        id,
        org,
        channel,
        body.customer_ref || null,
        body.agent_ref || null,
        body.terminal_ref || null,
        body.quote_id || null,
        reference,
        expires.toISOString(),
      ],
    );
    await logStatus(org, id, null, 'OPEN', 'session_opened');

    if (channel === 'AGENT') {
      await getPool().query(
        `INSERT INTO channel_session_steps
           (id, org_id, session_id, step_kind_code, prompt_summary, metadata)
         VALUES ($1,$2,$3,'AGENT_ATTR',$4,$5)`,
        [
          randomUUID(),
          org,
          id,
          'Agent attribution recorded',
          JSON.stringify({ agent_ref: body.agent_ref, terminal_ref: body.terminal_ref || null }),
        ],
      );
      try {
        await serviceFetch(`${UPSTREAM_RISK}/alerts`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': org },
          body: JSON.stringify({
            case_type_code: 'FRAUD',
            vector_code: 'OTHER',
            action_code: 'MONITOR',
            rule_hits: ['agent_channel_session'],
            metadata: { agent_ref: body.agent_ref, session_id: id },
          }),
        });
      } catch {
        // optional
      }
    }

    try {
      await serviceFetch(`${UPSTREAM_POLICY}/evaluations`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': org },
        body: JSON.stringify({
          subject_ref: body.customer_ref || id,
          decision_code: 'ALLOW',
          reason_codes: [`CHANNEL_${channel}`],
        }),
      });
    } catch {
      // optional
    }

    return {
      id,
      channel_code: channel,
      status: 'OPEN',
      reference_code: reference,
      expires_at: expires.toISOString(),
      playbook_hint:
        channel === 'USSD'
          ? 'Keep prompts concise; present fee before confirm; emit STATUS_REF on timeout'
          : channel === 'AGENT'
            ? 'Require AGENT_ATTR + DUAL_CONFIRM for sensitive cash-out'
            : 'Present counterparty, amount, fee, delivery state before confirm',
    };
  }

  @Post('sessions/:id/steps')
  async addStep(
    @Param('id') id: string,
    @Body()
    body: {
      step_kind_code: string;
      prompt_summary?: string;
      user_input_summary?: string;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    if (!body.step_kind_code) return { error: 'step_kind_code_required' };
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const s = await pool.query(
      `SELECT status, expires_at, channel_code FROM channel_sessions
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (s.rows.length === 0) return { error: 'session_not_found' };
    if (['COMPLETED', 'ABANDONED', 'FAILED'].includes(s.rows[0].status)) {
      return { error: 'session_closed', status: s.rows[0].status };
    }
    if (new Date(s.rows[0].expires_at).getTime() < Date.now()) {
      await pool.query(
        `UPDATE channel_sessions SET status = 'TIMED_OUT', updated_at = now() WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
      await logStatus(org, id, s.rows[0].status, 'TIMED_OUT', 'ttl_elapsed');
      await pool.query(
        `INSERT INTO channel_session_steps
           (id, org_id, session_id, step_kind_code, prompt_summary)
         VALUES ($1,$2,$3,'STATUS_REF',$4)`,
        [randomUUID(), org, id, `Timed out — use reference for support`],
      );
      return { error: 'session_timed_out', status: 'TIMED_OUT' };
    }

    const stepId = randomUUID();
    await pool.query(
      `INSERT INTO channel_session_steps
         (id, org_id, session_id, step_kind_code, prompt_summary, user_input_summary)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        stepId,
        org,
        id,
        body.step_kind_code,
        body.prompt_summary || null,
        body.user_input_summary || null,
      ],
    );

    if (body.step_kind_code === 'FEE_PRESENT' || body.step_kind_code === 'CONFIRM') {
      if (s.rows[0].status === 'OPEN') {
        await pool.query(
          `UPDATE channel_sessions SET status = 'AWAITING_CONFIRM', updated_at = now() WHERE id = $1 AND org_id = $2`,
          [id, org],
        );
        await logStatus(org, id, 'OPEN', 'AWAITING_CONFIRM', body.step_kind_code);
      }
    }

    return { id: stepId, session_id: id, step_kind_code: body.step_kind_code };
  }

  @Post('sessions/:id/complete')
  async complete(
    @Param('id') id: string,
    @Body() body: { payment_order_id?: string; quote_id?: string },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const s = await pool.query(
      `SELECT status, channel_code FROM channel_sessions
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (s.rows.length === 0) return { error: 'session_not_found' };
    const from = String(s.rows[0].status);
    if (!['OPEN', 'AWAITING_CONFIRM'].includes(from)) {
      return { error: 'invalid_transition', current_status: from };
    }
    if (s.rows[0].channel_code === 'AGENT') {
      const dual = await pool.query(
        `SELECT 1 FROM channel_session_steps
         WHERE session_id = $1 AND org_id = $2 AND step_kind_code = 'DUAL_CONFIRM' LIMIT 1`,
        [id, org],
      );
      if (dual.rowCount === 0) {
        return { error: 'dual_confirm_required_for_agent', note: 'Masterclass §84' };
      }
    }
    await pool.query(
      `UPDATE channel_sessions
       SET status = 'COMPLETED', payment_order_id = COALESCE($2, payment_order_id),
           quote_id = COALESCE($3, quote_id), updated_at = now()
       WHERE id = $1 AND org_id = $4`,
      [id, body.payment_order_id || null, body.quote_id || null, org],
    );
    await logStatus(org, id, from, 'COMPLETED', 'playbook_complete');
    return { id, status: 'COMPLETED' };
  }

  @Post('sessions/:id/abandon')
  async abandon(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const s = await getPool().query(
      `SELECT status FROM channel_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (s.rows.length === 0) return { error: 'session_not_found' };
    const from = String(s.rows[0].status);
    await getPool().query(
      `UPDATE channel_sessions SET status = 'ABANDONED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await logStatus(org, id, from, 'ABANDONED', 'abandoned');
    return { id, status: 'ABANDONED' };
  }

  @Get('sessions/by-reference/:code')
  async byReference(@Param('code') code: string, @Headers('x-org-id') orgIdHdr?: string) {
    const { rows } = await getPool().query(
      `SELECT id, channel_code, status, reference_code, expires_at, created_at
       FROM channel_sessions
       WHERE org_id = $1 AND reference_code = $2 AND deleted_at IS NULL`,
      [orgIdHdr || PLATFORM_OPERATOR_ORG_ID, code],
    );
    if (rows.length === 0) return { error: 'session_not_found' };
    return rows[0];
  }

  @Get('sessions/:id')
  async getSession(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT * FROM channel_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'session_not_found' };
    const steps = await pool.query(
      `SELECT id, step_kind_code, prompt_summary, user_input_summary, created_at
       FROM channel_session_steps WHERE session_id = $1 AND org_id = $2 ORDER BY created_at`,
      [id, org],
    );
    return { session: rows[0], steps: steps.rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('channel-service');

async function bootstrap() {
  enforceBootGuard('channel-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'channel-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
