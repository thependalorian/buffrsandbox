import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

// Buffr RegLens — Nest/TS scaffold matching other buffrsandbox services.
// Full agent/corpus port from ../reglens is follow-on. Findings never publish without HITL.

const HITL_ACTIONS: Record<string, string> = {
  APPROVE: 'APPROVED',
  REFINE: 'REFINED',
  REJECT: 'REJECTED',
};

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'buffr-reglens-service',
      product: 'Buffr RegLens',
      port: 3021,
    };
  }

  @Get('port-map')
  portMap() {
    return {
      product: 'Buffr RegLens',
      stack: 'NestJS + TypeScript (same as other buffrsandbox services)',
      upstream_reference: '../reglens/reglens',
      port: {
        workflow: 'triage → discover → retrieve → detect → validate → HITL → report',
        citation_verify: 'verbatim_quote substring check before publish (follow-on)',
        corpus: 'reglens/reglens/data → Buffr-managed corpus path (follow-on)',
        api_align: {
          'POST /runs': 'start analysis (stub)',
          'GET /runs/:id': 'status + findings',
          'POST /findings/:id/hitl': 'approve | refine | reject',
        },
      },
      non_goals: [
        'auto-licence',
        'publish findings without HITL',
        'gate Test-in-Sandbox on Buffr RegLens',
      ],
    };
  }

  @Post('runs')
  async startRun(
    @Body() body: { query_text: string; mode?: string; regulator_code?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    if (!body?.query_text?.trim()) {
      return { error: 'query_text_required' };
    }
    const mode = body.mode === 'EXHAUSTIVE' ? 'EXHAUSTIVE' : 'FAST';
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const runId = randomUUID();
    const findingId = randomUUID();
    await pool.query(
      `INSERT INTO buffr_reglens_runs
         (id, org_id, regulator_code, mode, status, query_text, coverage, created_by_user_id)
       VALUES ($1, $2, $3, $4, 'AWAITING_HITL', $5, $6::jsonb, $7)`,
      [
        runId,
        org,
        body.regulator_code || null,
        mode,
        body.query_text.trim(),
        JSON.stringify({
          scaffold: true,
          documents_examined: 0,
          note: 'full agent port follow-on',
        }),
        userId || null,
      ],
    );
    await pool.query(
      `INSERT INTO buffr_reglens_run_status_log
         (status_log_id, org_id, run_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'AWAITING_HITL', $4, $5)`,
      [
        randomUUID(),
        org,
        runId,
        'scaffold: stub run — HITL required before any publish',
        userId || null,
      ],
    );
    await pool.query(
      `INSERT INTO buffr_reglens_findings
         (id, org_id, run_id, finding_class, title, summary, citations, hitl_status)
       VALUES ($1, $2, $3, 'HORIZONTAL', $4, $5, '[]'::jsonb, 'PENDING')`,
      [
        findingId,
        org,
        runId,
        'Scaffold finding — replace with agent output',
        'Buffr RegLens scaffold: no corpus analysis yet. Approve/reject via HITL only after real port.',
      ],
    );
    return {
      id: runId,
      status: 'AWAITING_HITL',
      mode,
      scaffold: true,
      finding_ids: [findingId],
    };
  }

  @Get('runs')
  async listRuns(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT id, regulator_code, mode, status, query_text, coverage, created_at
       FROM buffr_reglens_runs
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [org],
    );
    return { runs: rows };
  }

  @Get('runs/:id')
  async getRun(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const run = await pool.query(
      `SELECT id, org_id, regulator_code, mode, status, query_text, coverage, metadata, created_at, updated_at
       FROM buffr_reglens_runs
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (run.rowCount === 0) {
      return { error: 'run_not_found' };
    }
    const findings = await pool.query(
      `SELECT id, finding_class, title, summary, confidence, citations,
              hitl_status, hitl_notes, hitl_at, created_at
       FROM buffr_reglens_findings
       WHERE run_id = $1 AND org_id = $2 AND deleted_at IS NULL
       ORDER BY created_at`,
      [id, org],
    );
    return { ...run.rows[0], findings: findings.rows };
  }

  @Post('findings/:id/hitl')
  async hitl(
    @Param('id') findingId: string,
    @Body() body: { action: string; notes?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const hitlStatus = HITL_ACTIONS[body?.action];
    if (!hitlStatus) {
      return { error: 'invalid_action', valid: Object.keys(HITL_ACTIONS) };
    }
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const updated = await pool.query(
      `UPDATE buffr_reglens_findings
       SET hitl_status = $1, hitl_notes = $2, hitl_by_user_id = $3,
           hitl_at = now(), updated_at = now()
       WHERE id = $4 AND org_id = $5 AND deleted_at IS NULL
       RETURNING id, run_id, hitl_status`,
      [hitlStatus, body.notes || null, userId || null, findingId, org],
    );
    if (updated.rowCount === 0) {
      return { error: 'finding_not_found' };
    }
    const { id: findingIdOut, run_id: runId, hitl_status: statusOut } = updated.rows[0];
    const pending = await pool.query(
      `SELECT COUNT(*)::int AS pending
       FROM buffr_reglens_findings
       WHERE run_id = $1 AND hitl_status = 'PENDING' AND deleted_at IS NULL`,
      [runId],
    );
    if (pending.rows[0].pending === 0) {
      await pool.query(
        `UPDATE buffr_reglens_runs SET status = 'COMPLETED', updated_at = now()
         WHERE id = $1 AND deleted_at IS NULL`,
        [runId],
      );
      await pool.query(
        `INSERT INTO buffr_reglens_run_status_log
           (status_log_id, org_id, run_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1, $2, $3, 'AWAITING_HITL', 'COMPLETED', $4, $5)`,
        [randomUUID(), org, runId, 'all findings HITL-decided', userId || null],
      );
    }
    return {
      finding_id: findingIdOut,
      run_id: runId,
      hitl_status: statusOut,
      action: body.action,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3021, '0.0.0.0');
  console.log('buffr-reglens-service listening on 3021');
}
bootstrap();
