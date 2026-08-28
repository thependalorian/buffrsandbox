import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

const SERVICE_NAME = 'ml-sandbox-service';
const PORT = 3017;

const VALID_TRANSITIONS: Record<string, string[]> = {
  PROVISIONING: ['READY'],
  READY: ['STOPPED'],
  STOPPED: [],
};

function runSandboxNotebook(notebookName: string, input: Record<string, unknown>) {
  const features = Array.isArray(input.features)
    ? (input.features as number[]).map((v) => Number(v)).filter((v) => Number.isFinite(v))
    : [];
  const mean = features.length ? features.reduce((a, b) => a + b, 0) / features.length : 0;
  const variance = features.length
    ? features.reduce((a, b) => a + (b - mean) ** 2, 0) / features.length
    : 0;
  const scores = {
    explainability: Math.min(0.99, 0.7 + mean * 0.1),
    robustness: Math.min(0.99, 0.65 + (1 - variance) * 0.2),
    privacy: 0.9,
    fairness: Math.min(0.99, 0.75 + (features.length > 3 ? 0.05 : 0)),
  };
  return {
    notebook: notebookName,
    model_version: 'sandbox-mlflow-stand-in-v1',
    scores,
    prediction: mean >= 0.5 ? 'approve' : 'review',
    feature_summary: { count: features.length, mean, variance },
    note: 'Structured sandbox pipeline — not arbitrary remote code execution',
  };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      runtime: 'structured-notebook-stand-in',
      note: 'Sandbox Jupyter/MLflow-stand-in — structured scoring pipelines in Postgres',
    };
  }

  @Post('sessions')
  async create(@Body() body: { notebook_profile?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const notebookProfile = body.notebook_profile || 'credit-risk-basic';
    await pool.query(
      `INSERT INTO ml_sandbox_sessions (id, org_id, status, notebook_profile)
       VALUES ($1, $2, 'PROVISIONING', $3)`,
      [id, org, notebookProfile],
    );
    await pool.query(
      `INSERT INTO ml_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    const endpointUrl = `/ml/sessions/${id}/notebooks/run`;
    await pool.query(
      `INSERT INTO ml_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'PROVISIONING', 'READY', 'notebook_runtime_ready')`,
      [randomUUID(), org, id],
    );
    await pool.query(
      `UPDATE ml_sandbox_sessions
       SET status = 'READY', endpoint_url = $1, updated_at = now()
       WHERE id = $2`,
      [endpointUrl, id],
    );
    return {
      id,
      org_id: org,
      status: 'READY',
      notebook_profile: notebookProfile,
      endpoint_url: endpointUrl,
      runtime: 'structured-notebook-stand-in',
    };
  }

  @Get('sessions')
  async list(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, status, notebook_profile, endpoint_url, created_at
       FROM ml_sandbox_sessions
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { sessions: rows };
  }

  @Get('sessions/:id')
  async get(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM ml_sandbox_sessions WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (rows.length === 0) {
      return { error: 'session_not_found' };
    }
    const runs = await pool.query(
      `SELECT count(*)::int AS n FROM ml_notebook_runs WHERE session_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return { ...rows[0], run_count: runs.rows[0]?.n ?? 0 };
  }

  @Post('sessions/:id/notebooks/run')
  async runNotebook(
    @Param('id') id: string,
    @Body() body: { notebook_name?: string; input?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const session = await pool.query(
      `SELECT status, notebook_profile FROM ml_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (session.rowCount === 0) return { error: 'session_not_found' };
    if (session.rows[0].status !== 'READY') {
      return { error: 'session_not_ready', status: session.rows[0].status };
    }
    const notebookName = body.notebook_name || session.rows[0].notebook_profile || 'credit-risk-basic';
    const input = body.input || { features: [0.4, 0.55, 0.62, 0.48] };
    const output = runSandboxNotebook(notebookName, input);
    const runId = randomUUID();
    await pool.query(
      `INSERT INTO ml_notebook_runs (id, org_id, session_id, notebook_name, status, input_payload, output_payload)
       VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6)`,
      [runId, org, id, notebookName, JSON.stringify(input), JSON.stringify(output)],
    );
    return { id: runId, session_id: id, status: 'COMPLETED', output };
  }

  @Get('sessions/:id/runs')
  async listRuns(@Param('id') id: string) {
    const { rows } = await getPool().query(
      `SELECT id, notebook_name, status, input_payload, output_payload, created_at
       FROM ml_notebook_runs
       WHERE session_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [id],
    );
    return { session_id: id, runs: rows };
  }

  @Post('sessions/:id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM ml_sandbox_sessions WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'session_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO ml_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE ml_sandbox_sessions SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    return { id, status: body.status };
  }

  @Post('sessions/:id/scorecard')
  async addScorecard(
    @Param('id') id: string,
    @Body()
    body: {
      reviewer_user_id?: string;
      explainability_score?: number;
      robustness_score?: number;
      privacy_score?: number;
      fairness_score?: number;
      notes?: string;
    },
  ) {
    const pool = getPool();
    const session = await pool.query(`SELECT org_id FROM ml_sandbox_sessions WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (session.rowCount === 0) {
      return { error: 'session_not_found' };
    }
    const scorecardId = randomUUID();
    await pool.query(
      `INSERT INTO ml_sandbox_scorecards
         (id, org_id, session_id, reviewer_user_id, explainability_score, robustness_score, privacy_score, fairness_score, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        scorecardId,
        session.rows[0].org_id,
        id,
        body.reviewer_user_id || null,
        body.explainability_score ?? null,
        body.robustness_score ?? null,
        body.privacy_score ?? null,
        body.fairness_score ?? null,
        body.notes || null,
      ],
    );
    return { id: scorecardId, session_id: id };
  }

  @Get('sessions/:id/scorecards')
  async listScorecards(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, reviewer_user_id, explainability_score, robustness_score, privacy_score, fairness_score, notes, created_at
       FROM ml_sandbox_scorecards WHERE session_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [id],
    );
    return { session_id: id, scorecards: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
