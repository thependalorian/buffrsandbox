import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

const SERVICE_NAME = 'ml-sandbox-service';
const PORT = Number(process.env.PORT) || 3017;

const VALID_TRANSITIONS: Record<string, string[]> = {
  PROVISIONING: ['READY'],
  READY: ['STOPPED'],
  STOPPED: [],
};

// Fixed labeled calibration set (credit-risk-basic notebook) — a small, deterministic
// stand-in "test set" so a session run can report real supervised-evaluation metrics
// (confusion matrix, accuracy, precision, recall, AUC) instead of only scoring the
// single live input vector. This is the evaluation-stage gap closed against
// "Data Science for Business" (Provost & Fawcett) chapters 5, 7, and 8: a model's
// quality is judged on held-out labeled data, not on how it scores one unlabeled
// instance — see docs/ai-ml-sandbox-reference.md "Source 3".
const CREDIT_RISK_CALIBRATION_SET: Array<{ features: number[]; label: 0 | 1 }> = [
  { features: [0.82, 0.75, 0.9, 0.68], label: 1 },
  { features: [0.71, 0.65, 0.6, 0.72], label: 1 },
  { features: [0.6, 0.58, 0.55, 0.5], label: 1 },
  { features: [0.55, 0.52, 0.48, 0.6], label: 1 },
  { features: [0.51, 0.49, 0.53, 0.47], label: 1 },
  { features: [0.5, 0.5, 0.5, 0.5], label: 0 },
  { features: [0.48, 0.46, 0.44, 0.5], label: 1 },
  { features: [0.45, 0.4, 0.42, 0.38], label: 0 },
  { features: [0.4, 0.35, 0.3, 0.33], label: 0 },
  { features: [0.35, 0.3, 0.28, 0.32], label: 0 },
  { features: [0.3, 0.25, 0.2, 0.22], label: 0 },
  { features: [0.22, 0.18, 0.15, 0.2], label: 0 },
];

function scoreInstance(features: number[]): number {
  return features.length ? features.reduce((a, b) => a + b, 0) / features.length : 0;
}

// AUC via the Mann-Whitney rank-sum identity: rank every instance by score, sum the
// ranks held by the positive class, subtract the minimum possible sum. Standard
// closed-form estimator — see "Data Science for Business" ch. 8, "The Area Under the
// ROC Curve (AUC)".
function computeAuc(scored: Array<{ score: number; label: 0 | 1 }>): number | null {
  const positives = scored.filter((s) => s.label === 1).length;
  const negatives = scored.length - positives;
  if (positives === 0 || negatives === 0) return null;
  const ranked = [...scored].sort((a, b) => a.score - b.score);
  let rank = 1;
  let rankSumPositive = 0;
  for (const item of ranked) {
    if (item.label === 1) rankSumPositive += rank;
    rank += 1;
  }
  return (rankSumPositive - (positives * (positives + 1)) / 2) / (positives * negatives);
}

function evaluateOnCalibrationSet(threshold: number) {
  const scored = CREDIT_RISK_CALIBRATION_SET.map((row) => ({
    score: scoreInstance(row.features),
    label: row.label,
  }));
  let truePositive = 0;
  let falsePositive = 0;
  let trueNegative = 0;
  let falseNegative = 0;
  for (const { score, label } of scored) {
    const predicted = score >= threshold ? 1 : 0;
    if (predicted === 1 && label === 1) truePositive += 1;
    else if (predicted === 1 && label === 0) falsePositive += 1;
    else if (predicted === 0 && label === 0) trueNegative += 1;
    else falseNegative += 1;
  }
  const total = scored.length;
  const accuracy = (truePositive + trueNegative) / total;
  const precision = truePositive + falsePositive > 0 ? truePositive / (truePositive + falsePositive) : null;
  const recall = truePositive + falseNegative > 0 ? truePositive / (truePositive + falseNegative) : null;
  return {
    confusion_matrix: { true_positive: truePositive, false_positive: falsePositive, true_negative: trueNegative, false_negative: falseNegative },
    accuracy,
    precision,
    recall,
    auc: computeAuc(scored),
    n: total,
  };
}

/**
 * Leakage check (docs/ai-ml-sandbox-reference.md §3.3): the credit-scoring notebook
 * accepts optional `named_features` alongside the anonymous `features` array; any
 * named feature tagged `available_at_underwriting: false` in the `ml_feature_manifest`
 * type_definition domain (0060) is a leakage feature — a value only knowable after
 * loan disbursement/maturity, the exact analogue to "total webpages visited in the
 * session" (Provost & Fawcett ch. 2). Unknown feature names (not in the manifest) are
 * passed through unflagged — the manifest only covers the credit-risk-basic profile.
 */
async function checkFeatureLeakage(
  notebookProfile: string,
  namedFeatures: Record<string, number>,
): Promise<{ status: 'PASS' | 'FAIL' | 'NOT_APPLICABLE'; leakageFeatures: string[]; uncatalogedFeatures: string[] }> {
  const names = Object.keys(namedFeatures);
  if (names.length === 0) {
    return { status: 'NOT_APPLICABLE', leakageFeatures: [], uncatalogedFeatures: [] };
  }
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT code, metadata->>'available_at_underwriting' AS available_at_underwriting
     FROM type_definition
     WHERE domain = 'ml_feature_manifest' AND metadata->>'notebook_profile' = $1 AND active = true`,
    [notebookProfile],
  );
  const manifest = new Map(rows.map((r) => [r.code as string, r.available_at_underwriting === 'true']));
  const leakageFeatures = names.filter((n) => manifest.has(n) && manifest.get(n) === false);
  const uncatalogedFeatures = names.filter((n) => !manifest.has(n));
  return { status: leakageFeatures.length > 0 ? 'FAIL' : 'PASS', leakageFeatures, uncatalogedFeatures };
}

function runSandboxNotebook(notebookName: string, input: Record<string, unknown>) {
  const features = Array.isArray(input.features)
    ? (input.features as number[]).map((v) => Number(v)).filter((v) => Number.isFinite(v))
    : [];
  const mean = scoreInstance(features);
  const threshold = 0.5;
  return {
    notebook: notebookName,
    model_version: 'sandbox-mlflow-stand-in-v1',
    prediction: mean >= threshold ? 'approve' : 'review',
    prediction_score: mean,
    // Quantitative evaluation against the fixed calibration set above — real
    // classifier metrics (Ch. 7-8), not a heuristic. Deliberately named
    // `evaluation`, distinct from `ml_sandbox_scorecards`' reviewer-entered
    // explainability/robustness/privacy/fairness dimensions: those are a human
    // judgment call captured via POST /sessions/:id/scorecard, not measured
    // against ground truth, and must never be confused with this.
    evaluation: evaluateOnCalibrationSet(threshold),
    note:
      'Structured sandbox pipeline over a fixed labeled calibration set — not arbitrary ' +
      'remote code execution, and not a claim of production model quality.',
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
       WHERE id = $2 AND org_id = $3`,
      [endpointUrl, id, org],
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
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM ml_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (rows.length === 0) {
      return { error: 'session_not_found' };
    }
    const runs = await pool.query(
      `SELECT count(*)::int AS n FROM ml_notebook_runs WHERE session_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { ...rows[0], run_count: runs.rows[0]?.n ?? 0 };
  }

  @Post('sessions/:id/notebooks/run')
  async runNotebook(
    @Param('id') id: string,
    @Body()
    body: {
      notebook_name?: string;
      input?: Record<string, unknown>;
      named_features?: Record<string, number>;
      override_leakage_check?: boolean;
    },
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
    const namedFeatures = body.named_features || {};
    const leakageCheck = await checkFeatureLeakage(notebookName, namedFeatures);

    if (leakageCheck.status === 'FAIL' && !body.override_leakage_check) {
      const runId = randomUUID();
      await pool.query(
        `INSERT INTO ml_notebook_runs (id, org_id, session_id, notebook_name, status, input_payload, output_payload)
         VALUES ($1, $2, $3, $4, 'LEAKAGE_REJECTED', $5, $6)`,
        [
          runId,
          org,
          id,
          notebookName,
          JSON.stringify({ ...input, named_features: namedFeatures }),
          JSON.stringify({ leakage_check: leakageCheck }),
        ],
      );
      return {
        id: runId,
        session_id: id,
        status: 'LEAKAGE_REJECTED',
        error: 'feature_leakage_detected',
        leakage_check: leakageCheck,
        note: 'Rejected: these features would not be known at underwriting time and would make the sandbox model look better than it could ever perform in production. Pass override_leakage_check: true to run anyway (recorded as an override).',
      };
    }

    const output = { ...runSandboxNotebook(notebookName, input), leakage_check: leakageCheck };
    const runId = randomUUID();
    await pool.query(
      `INSERT INTO ml_notebook_runs (id, org_id, session_id, notebook_name, status, input_payload, output_payload)
       VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6)`,
      [runId, org, id, notebookName, JSON.stringify({ ...input, named_features: namedFeatures }), JSON.stringify(output)],
    );
    return { id: runId, session_id: id, status: 'COMPLETED', output };
  }

  @Get('sessions/:id/runs')
  async listRuns(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, notebook_name, status, input_payload, output_payload, created_at
       FROM ml_notebook_runs
       WHERE session_id = $1 AND org_id = $2 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { session_id: id, runs: rows };
  }

  @Post('sessions/:id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM ml_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, callerOrg || PLATFORM_OPERATOR_ORG_ID]);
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
    await pool.query(`UPDATE ml_sandbox_sessions SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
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
   @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const session = await pool.query(`SELECT org_id FROM ml_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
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
  async listScorecards(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, reviewer_user_id, explainability_score, robustness_score, privacy_score, fairness_score, notes, created_at
       FROM ml_sandbox_scorecards WHERE session_id = $1 AND org_id = $2 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { session_id: id, scorecards: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('ml-sandbox-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'ml-sandbox-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
