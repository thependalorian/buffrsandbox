import { corsOptions, createTenantMiddleware, enforceBootGuard, isServiceCall, roleViolation, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, ConflictException, Controller, ForbiddenException, HttpException, Get, Post, Body, Param, Headers, Module, NotFoundException, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { readBianFile } from '@buffrsandbox/institution-packs';
import type pg from 'pg';
import { assessPack, type RiskCheck } from './risk-demo';
import { ModelDetector, ModelNotConfigured, quoteOf, RuleBasedDetector, type CorpusProvision, type DetectionRule, type Detector } from './detector';
import { ModelUnavailable, OllamaClient } from './ollama-client';
import { runPrecheck, runCompare } from './analysis';
import { decisionGate, getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';

/**
 * RegLens finding lifecycle (tables reglens_*, renamed from buffr_reglens_* by 0109). A finding moves DETECTED, MECHANICALLY_VALIDATED, HITL_PENDING,
 * then a named human decides APPROVED, REJECTED or REFINEMENT_REQUESTED, and only an APPROVED finding
 * can be PUBLISHED. The allowed moves and who may make them are configuration rows
 * (`reglens_finding_status`, migration 0094). Every move writes a status log row in the same
 * transaction, so a restart loses nothing. A deterministic rule detector and an Ollama-backed model
 * detector are built (POST /runs/:id/detect); triage, retrieval, exhaustive sweep, pre-rulemaking
 * check, cross-border comparison and the rest of the upstream agent workflow are not ported (see
 * GET /port-map). Findings may also arrive from an analysis service or a reviewer role.
 */

type Headers_ = Record<string, string | string[] | undefined>;
type ActorClass = 'SUBMITTER' | 'REVIEWER';
type Citation = { citation_code?: string; verbatim_quote?: string };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Read access: a decision role. */
function requireReviewerRole(headers: Headers_): void {
  const v = roleViolation(headers, ['REGULATOR', 'PLATFORM_ADMIN']);
  if (v) throw new ForbiddenException(v);
}

/** Submitting or revising a finding: an analysis service, or a reviewer role. Never a decision. */
function requireSubmitter(headers: Headers_): void {
  if (isServiceCall(headers)) return;
  requireReviewerRole(headers);
}

/** A decision: a named human with a decision role and fresh MFA. A service account never qualifies,
 *  even when it also presents a session. Header-trust demo identities are not named people. */
async function requireNamedReviewer(headers: Headers_): Promise<string> {
  if (isServiceCall(headers)) {
    throw new ForbiddenException({ error: 'service_account_cannot_decide', detail: 'approval and publication need a named human reviewer' });
  }
  const v = await decisionGate(getPool(), headers);
  if (v) throw new ForbiddenException(v);
  const userId = first(headers['x-user-id']);
  if (first(headers['x-auth-trust-mode']) !== 'session' || !userId) {
    throw new ForbiddenException({ error: 'named_reviewer_required', detail: 'a verified session is required' });
  }
  return userId;
}

const normalise = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();

/** Check each citation against the corpus: the provision exists and contains the quoted text. */
async function validateCitations(pool: pg.Pool, citations: Citation[]) {
  const results: Array<{ citation_code: string | null; ok: boolean; reason?: string; instrument_in_force?: boolean }> = [];
  for (const c of citations) {
    const code = c?.citation_code?.trim();
    const quote = c?.verbatim_quote?.trim();
    if (!code || !quote) {
      results.push({ citation_code: code ?? null, ok: false, reason: 'citation_code_and_verbatim_quote_required' });
      continue;
    }
    const { rows } = await pool.query(
      `SELECT p.verbatim_excerpt, i.in_force FROM reglens_provisions p
       JOIN reglens_instruments i ON i.id = p.instrument_id
       WHERE p.org_id = $1 AND p.citation_code = $2 AND p.deleted_at IS NULL`,
      [PLATFORM_OPERATOR_ORG_ID, code],
    );
    if (rows.length === 0) {
      results.push({ citation_code: code, ok: false, reason: 'provision_not_in_corpus' });
    } else if (!rows[0].verbatim_excerpt || !normalise(rows[0].verbatim_excerpt).includes(normalise(quote))) {
      results.push({ citation_code: code, ok: false, reason: 'quote_not_found_in_provision' });
    } else {
      results.push({ citation_code: code, ok: true, instrument_in_force: rows[0].in_force });
    }
  }
  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}

type Move = { to: string; by: ActorClass };
async function allowedMoves(client: pg.PoolClient, from: string): Promise<Move[]> {
  const { rows } = await client.query(
    `SELECT metadata->'next' AS next FROM type_definition WHERE domain = 'reglens_finding_status' AND code = $1 AND active = true`,
    [from],
  );
  return Array.isArray(rows[0]?.next) ? rows[0].next : [];
}

/** Keep the run's status in step with its findings, logging a change. */
async function syncRunStatus(client: pg.PoolClient, org: string, runId: string, userId: string | null) {
  const { rows } = await client.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status IN ('DETECTED', 'MECHANICALLY_VALIDATED', 'HITL_PENDING', 'REFINEMENT_REQUESTED'))::int AS open
     FROM reglens_findings WHERE run_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
    [runId, org],
  );
  const next = rows[0].total === 0 ? 'PENDING' : rows[0].open > 0 ? 'AWAITING_HITL' : 'COMPLETED';
  const cur = await client.query(`SELECT status FROM reglens_runs WHERE id = $1 AND org_id = $2 FOR UPDATE`, [runId, org]);
  if (cur.rows[0] && cur.rows[0].status !== next) {
    await client.query(`UPDATE reglens_runs SET status = $3, updated_at = now() WHERE id = $1 AND org_id = $2`, [runId, org, next]);
    await client.query(
      `INSERT INTO reglens_run_status_log (status_log_id, org_id, run_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, 'findings changed', $6)`,
      [randomUUID(), org, runId, cur.rows[0].status, next, userId],
    );
  }
}

/**
 * Move one finding to a new state, atomically. The move must be listed in configuration for the
 * current state and for this kind of actor. The status log row is written in the same transaction.
 */
async function moveFinding(
  org: string, findingId: string, to: string, actor: ActorClass, userId: string | null, reason: string,
  extra: { set?: Record<string, unknown>; after?: (client: pg.PoolClient) => Promise<void> } = {},
) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const cur = await client.query(
      `SELECT status, run_id FROM reglens_findings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL FOR UPDATE`,
      [findingId, org],
    );
    if (cur.rowCount === 0) throw new NotFoundException({ error: 'finding_not_found' });
    const from: string = cur.rows[0].status;
    const moves = await allowedMoves(client, from);
    const move = moves.find((m) => m.to === to);
    if (!move) throw new ConflictException({ error: 'invalid_transition', from, to, allowed: moves.map((m) => m.to) });
    if (move.by === 'REVIEWER' && actor !== 'REVIEWER') {
      throw new ForbiddenException({ error: 'reviewer_required', from, to });
    }
    const sets = ['status = $3', 'updated_at = now()'];
    const params: unknown[] = [findingId, org, to];
    for (const [col, val] of Object.entries(extra.set ?? {})) {
      params.push(val);
      sets.push(`${col} = $${params.length}`);
    }
    await client.query(`UPDATE reglens_findings SET ${sets.join(', ')} WHERE id = $1 AND org_id = $2`, params);
    await client.query(
      `INSERT INTO reglens_finding_status_log (status_log_id, org_id, finding_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), org, findingId, from, to, reason, userId],
    );
    await syncRunStatus(client, org, cur.rows[0].run_id, userId);
    await extra.after?.(client);
    await client.query('COMMIT');
    return { id: findingId, run_id: cur.rows[0].run_id as string, from, to };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

type NewFinding = { finding_type_code: string; title: string; summary: string | null; confidence: number | null; citations: Citation[] };

/** Records a finding as DETECTED with its status log row and syncs the run, in one transaction. */
async function insertFinding(org: string, runId: string, actorId: string | null, service: boolean, f: NewFinding): Promise<string> {
  const id = randomUUID();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO reglens_findings (id, org_id, run_id, finding_type_code, title, summary, confidence, citations, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, 'DETECTED')`,
      [id, org, runId, f.finding_type_code, f.title, f.summary, f.confidence, JSON.stringify(f.citations)],
    );
    await client.query(
      `INSERT INTO reglens_finding_status_log (status_log_id, org_id, finding_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'DETECTED', $4, $5)`,
      [randomUUID(), org, id, service ? 'submitted by an analysis service' : 'recorded by a reviewer role', actorId],
    );
    await syncRunStatus(client, org, runId, actorId);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  return id;
}

/** Citation check, then DETECTED to MECHANICALLY_VALIDATED to HITL_PENDING; a failed check asks for refinement. Never approves. */
async function validateFinding(org: string, id: string, actorId: string | null) {
  const row = await getPool().query(`SELECT status, citations FROM reglens_findings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  if (row.rowCount === 0) throw new NotFoundException({ error: 'finding_not_found' });
  const result = await validateCitations(getPool(), row.rows[0].citations as Citation[]);
  const validation = { checked_at: new Date().toISOString(), ok: result.ok, results: result.results };
  if (!result.ok) {
    const reason = result.results.length === 0 ? 'no citations' : 'citation check failed';
    await moveFinding(org, id, 'REFINEMENT_REQUESTED', 'SUBMITTER', actorId, reason, { set: { validation: JSON.stringify(validation) } });
    return { id, status: 'REFINEMENT_REQUESTED', validation };
  }
  await moveFinding(org, id, 'MECHANICALLY_VALIDATED', 'SUBMITTER', actorId, 'citations verified against the corpus', { set: { validation: JSON.stringify(validation) } });
  await moveFinding(org, id, 'HITL_PENDING', 'SUBMITTER', actorId, 'queued for human review');
  return { id, status: 'HITL_PENDING', validation };
}

/** Opens a PENDING run and its first status log row. */
async function openRun(org: string, regulatorId: string | null, mode: string, queryText: string, coverage: Record<string, unknown>, actorId: string | null): Promise<string> {
  const runId = randomUUID();
  await getPool().query(
    `INSERT INTO reglens_runs (id, org_id, regulator_id, mode_code, status, query_text, coverage, created_by_user_id)
     VALUES ($1, $2, $3, $4, 'PENDING', $5, $6::jsonb, $7)`,
    [runId, org, regulatorId, mode, queryText, JSON.stringify(coverage), actorId],
  );
  await getPool().query(
    `INSERT INTO reglens_run_status_log (status_log_id, org_id, run_id, old_status, new_status, reason, changed_by_user_id)
     VALUES ($1, $2, $3, NULL, 'PENDING', 'run opened; no findings until one is submitted', $4)`,
    [randomUUID(), org, runId, actorId],
  );
  return runId;
}

async function loadRules(): Promise<DetectionRule[]> {
  const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'reglens_detection_rule' AND active = true ORDER BY sort_order`);
  return rows.map((r) => ({ code: r.code, label: r.label, finding_type_code: r.metadata.finding_type_code, keywords_all: r.metadata.keywords_all, min_instruments: r.metadata.min_instruments ?? 2 }));
}
async function findingTypes(): Promise<string[]> {
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = 'reglens_finding_type' AND active = true`);
  return rows.map((r) => r.code);
}
async function loadProvisions(): Promise<CorpusProvision[]> {
  const { rows } = await getPool().query(
    `SELECT p.citation_code, i.code AS instrument_code, i.issuer_code, p.verbatim_excerpt AS text
     FROM reglens_provisions p JOIN reglens_instruments i ON i.id = p.instrument_id
     WHERE p.org_id = $1 AND p.deleted_at IS NULL AND i.deleted_at IS NULL AND i.in_force = true AND coalesce(p.verbatim_excerpt, '') <> ''`,
    [PLATFORM_OPERATOR_ORG_ID],
  );
  return rows;
}
/** Synthetic bank statistics over HTTP (bank-simulator-service is the sole writer of that data). */
async function syntheticStats(): Promise<{ consulted: boolean; stats?: unknown }> {
  const base = process.env.UPSTREAM_BANK;
  const token = process.env.SANDBOX_SERVICE_TOKEN;
  if (!base || !token) return { consulted: false };
  try {
    const res = await serviceFetch(`${base}/stats`, { headers: { 'x-service-token': token }, signal: AbortSignal.timeout(3000) });
    return res.ok ? { consulted: true, stats: await res.json() } : { consulted: false };
  } catch {
    return { consulted: false };
  }
}

const HITL_ACTIONS: Record<string, string> = { APPROVE: 'APPROVED', REJECT: 'REJECTED', REFINE: 'REFINEMENT_REQUESTED' };

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'reglens-service', product: 'Buffr RegLens', port: 3021 };
  }

  @Get('port-map')
  portMap() {
    return {
      product: 'Buffr RegLens',
      stack: 'NestJS + TypeScript (same as other buffrsandbox services)',
      ported_from_upstream: {
        finding_lifecycle: 'DETECTED -> MECHANICALLY_VALIDATED -> HITL_PENDING -> APPROVED/REJECTED/REFINEMENT_REQUESTED -> PUBLISHED/ARCHIVED, with status logs and a named reviewer with fresh MFA',
        citation_check: 'every citation must exist in the corpus and contain the quoted text (substring match)',
        rule_detector: 'deterministic rule baseline over the in-force corpus; rules are rows in type_definition domain reglens_detection_rule',
        model_detector: 'ModelClient adapter on local Ollama (DEC-26); 503 when unconfigured or non-loopback, 502 on unparseable output; citations are dropped when ungrounded, never repaired',
        risk_demo: 'national-simulation RISK-DEMO reads an institution BIAN risk pack and checks three supervisory-reporting statements (PSD-12, FIC, PSD-1)',
        corpus_read: 'instruments and provisions seeded by migrations 0080-0210; GET /corpus/instruments and /corpus/provisions',
        synthetic_context: 'GET /stats on bank-simulator-service is consulted and stored on the run coverage',
      },
      not_ported: {
        triage_and_intent_gating: 'upstream classifies every request before retrieval (greeting/off-topic/unanswerable short-circuit); not ported: every run is an analysis run',
        retrieval_and_reranking: 'upstream decomposes the query into sub-queries, runs hybrid (vector + keyword) search and LLM reranking; buffrsandbox has no embedding client or pgvector hybrid search, so retrieval is not available',
        exhaustive_sweep: 'upstream sweeps every document with a per-document obligation digest; not ported: detect runs over the provision corpus only',
        pre_rulemaking_check: 'PORTED as advisory POST /precheck: full-corpus comparison, citations grounded; no findings created, nothing published',
        cross_border_comparison: 'PORTED as advisory POST /compare: framework comparison over the seeded corpus, filtered by issuer/instrument',
        drift_detection: 'upstream flags findings invalidated by superseded documents; not ported: in_force is recorded but no re-validation trigger exists',
        structural_fingerprinting: 'upstream captures drafting conventions; not ported',
        raci_signoff_gate: 'upstream requires an accountable sign-off distinct from the drafting agent after HITL; buffrsandbox collapses this into the named reviewer with MFA on approve/publish',
        quality_judge: 'upstream LLM-as-judge scores the report against quality goals and loops back; not ported',
        hash_chained_audit: 'upstream keeps a hash-chained audit log with a verification endpoint; buffrsandbox writes reglens_*_status_log rows and audit events but without chaining',
        document_management: 'upstream uploads, parses and chunks documents into pgvector; buffrsandbox corpus is seeded by migration only, with no upload or chunking path',
        corpus_chunks: 'reglens_corpus_chunks exists (migration 0097) but is empty; no writer in this service',
      },
      upstream_reference: '../reglens/reglens (Python/LangGraph; port-source only, not a separate product)',
      rationale: 'Porting the upstream agent workflow requires an embedding/retrieval layer and an agent framework that are not present in this NestJS service. The corpus here is seeded provisions, not ingested chunks. Capabilities above are listed so the gap is explicit rather than implied.',
      non_goals: ['auto-licence', 'publish findings without a human decision', 'gate Test-in-Sandbox on Buffr RegLens'],
    };
  }

  /** Opens a run. It creates no findings: the detection engine is not built. */
  @Post('runs')
  async startRun(
    @Body() body: { query_text: string; mode_code?: string; regulator_code?: string },
    @Headers() headers: Headers_ = {},
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    requireSubmitter(headers);
    if (!body?.query_text?.trim()) throw new BadRequestException({ error: 'query_text_required' });
    const mode = body.mode_code === 'EXHAUSTIVE' ? 'EXHAUSTIVE' : 'FAST';
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    let regulatorId: string | null = null;
    if (body.regulator_code) {
      const reg = await pool.query(`SELECT id FROM regulators WHERE org_id = $1 AND code = $2 AND deleted_at IS NULL`, [PLATFORM_OPERATOR_ORG_ID, body.regulator_code]);
      if (reg.rowCount === 0) throw new BadRequestException({ error: 'regulator_not_found', code: body.regulator_code });
      regulatorId = reg.rows[0].id;
    }
    const runId = await openRun(org, regulatorId, mode, body.query_text.trim(), { detection_engine: 'not run', findings_source: 'submitted' }, isServiceCall(headers) ? null : userId || null);
    return { id: runId, status: 'PENDING', mode_code: mode, finding_ids: [] };
  }

  /** Records a finding against a run. It starts DETECTED. */
  @Post('runs/:id/findings')
  async submitFinding(
    @Param('id') runId: string,
    @Body() body: { finding_type_code?: string; title?: string; summary?: string; confidence?: number; citations?: Citation[] },
    @Headers() headers: Headers_ = {},
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    if (!body?.title?.trim()) throw new BadRequestException({ error: 'title_required' });
    const cls = body.finding_type_code || 'HORIZONTAL';
    const known = await pool.query(`SELECT 1 FROM type_definition WHERE domain = 'reglens_finding_type' AND code = $1 AND active = true`, [cls]);
    if (known.rowCount === 0) throw new BadRequestException({ error: 'invalid_finding_type', code: cls });
    const run = await pool.query(`SELECT 1 FROM reglens_runs WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [runId, org]);
    if (run.rowCount === 0) throw new NotFoundException({ error: 'run_not_found' });
    const actorId = isServiceCall(headers) ? null : userId || null;
    const id = await insertFinding(org, runId, actorId, isServiceCall(headers), { finding_type_code: cls, title: body.title.trim(), summary: body.summary ?? null, confidence: body.confidence ?? null, citations: body.citations ?? [] });
    return { id, run_id: runId, status: 'DETECTED' };
  }

  /**
   * Runs the configured detector over the in-force corpus and records each proposal as a finding that
   * is citation-checked and queued for a named human. The model detector needs a provider decision (G-008).
   */
  @Post('runs/:id/detect')
  async detect(
    @Param('id') runId: string,
    @Body() body: { detector?: string } = {},
    @Headers() headers: Headers_ = {},
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const run = await getPool().query(`SELECT 1 FROM reglens_runs WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [runId, org]);
    if (run.rowCount === 0) throw new NotFoundException({ error: 'run_not_found' });
    const provisions = await loadProvisions();
    let detector: Detector;
    if (body?.detector === 'model') {
      try { detector = new ModelDetector(new OllamaClient(), await findingTypes()); }
      catch (e) { if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, 503); throw e; }
    }
    else if (!body?.detector || body.detector === 'rules') detector = new RuleBasedDetector(await loadRules());
    else throw new BadRequestException({ error: 'unknown_detector', allowed: ['rules', 'model'] });
    let proposed;
    try {
      proposed = await detector.detect(provisions);
    } catch (e) {
      if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, e.code === 'model_output_invalid' ? 502 : 503);
      if (e instanceof ModelNotConfigured) throw new HttpException({ error: 'model_provider_not_configured', detail: 'no model provider is configured (G-008)' }, 503);
      throw e;
    }
    const actorId = isServiceCall(headers) ? null : userId || null;
    const findings = [];
    for (const f of proposed) {
      const id = await insertFinding(org, runId, actorId, isServiceCall(headers), { finding_type_code: f.finding_type_code, title: f.title, summary: f.summary, confidence: f.confidence, citations: f.citations });
      findings.push(await validateFinding(org, id, actorId));
    }
    await getPool().query(`UPDATE reglens_runs SET coverage = coverage || $3::jsonb, updated_at = now() WHERE id = $1 AND org_id = $2`, [runId, org, JSON.stringify({ detection_engine: detector.name, provisions_scanned: provisions.length })]);
    return { run_id: runId, detector: detector.name, provisions_scanned: provisions.length, findings };
  }

  /**
   * Runs one national-simulation RISK-DEMO scenario: reads the institution's BIAN risk pack, checks it
   * against the configured supervisory-reporting checks, adds the synthetic bank statistics when the bank
   * simulator is reachable, and records one finding in HITL_PENDING. It never approves or publishes.
   */
  @Post('risk-demo/:scenario_id')
  async riskDemo(@Param('scenario_id') scenarioId: string, @Headers() headers: Headers_ = {}, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const code = /^([A-Z]+)-RISK-DEMO$/.exec(scenarioId)?.[1];
    const pack = code ? await getPool().query(`SELECT metadata FROM type_definition WHERE domain = 'reglens_risk_demo_pack' AND code = $1 AND active = true`, [code]) : null;
    if (!code || !pack || pack.rowCount === 0) throw new NotFoundException({ error: 'risk_demo_scenario_not_found', scenario_id: scenarioId });
    const { ba_dir, ba_file } = pack.rows[0].metadata as { ba_dir: string; ba_file: string };
    let md: string;
    try { md = readBianFile(ba_dir, ba_file); } catch { throw new ConflictException({ error: 'risk_pack_not_available', ba_dir, ba_file }); }
    const checkRows = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'reglens_risk_demo_check' AND active = true ORDER BY sort_order`);
    const checks: RiskCheck[] = checkRows.rows.map((r) => ({ code: r.code, label: r.label, keywords_any: r.metadata.keywords_any, citations: r.metadata.citations }));
    const assessment = assessPack(md, checks);
    const synthetic = await syntheticStats();
    const actorId = isServiceCall(headers) ? null : userId || null;
    const runId = await openRun(org, null, 'FAST', `risk-demo ${scenarioId}`, { detection_engine: 'risk-demo', scenario_id: scenarioId, pack: `${ba_dir}/bian/${ba_file}`, sections: assessment.sections, results: assessment.results, synthetic_data: synthetic }, actorId);
    const wanted = (assessment.failed.length > 0 ? checks.filter((c) => assessment.failed.some((f) => f.code === c.code)) : checks).flatMap((c) => c.citations);
    const provisions = (await loadProvisions()).filter((p) => wanted.includes(p.citation_code));
    const failedLabels = assessment.failed.map((f) => f.label);
    const id = await insertFinding(org, runId, actorId, isServiceCall(headers), {
      finding_type_code: 'GAP',
      title: `${code} risk demo: ${assessment.failed.length} of ${assessment.results.length} supervisory-reporting checks not stated in the published risk pack`,
      summary: assessment.failed.length === 0 ? 'Every supervisory-reporting check is stated in the pack. A reviewer confirms the pack wording.' : `Not stated: ${failedLabels.join('; ')}. The pack is public customer guidance, so a missing statement is a question for the institution, not proof of non-compliance.`,
      confidence: 0.5,
      citations: provisions.map((p) => ({ citation_code: p.citation_code, verbatim_quote: quoteOf(p.text) })),
    });
    const finding = await validateFinding(org, id, actorId);
    return { scenario_id: scenarioId, run_id: runId, finding_id: id, status: finding.status, checks: assessment.results, synthetic_data: synthetic };
  }

  /** Pre-rulemaking check: compares a draft against the in-force corpus and returns conflicts. Advisory only; no findings are created and nothing is published. Runs over the full seeded provision corpus (exhaustive), not hybrid retrieval. */
  @Post('precheck')
  async precheck(
    @Body() body: { draft_title?: string; draft_text?: string },
    @Headers() headers: Headers_ = {},
  ) {
    requireSubmitter(headers);
    if (!body?.draft_title?.trim()) throw new BadRequestException({ error: 'draft_title_required' });
    if (!body?.draft_text?.trim()) throw new BadRequestException({ error: 'draft_text_required' });
    const provisions = await loadProvisions();
    let client: OllamaClient;
    try { client = new OllamaClient(); } catch (e) { if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, 503); throw e; }
    try {
      return await runPrecheck(client, body.draft_title.trim(), body.draft_text.trim(), provisions);
    } catch (e) {
      if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, e.code === 'model_output_invalid' ? 502 : 503);
      throw e;
    }
  }

  /** Cross-border / cross-framework comparison of two frameworks on a topic. Advisory only. */
  @Post('compare')
  async compare(
    @Body() body: { label_a?: string; label_b?: string; filter_a?: Record<string, unknown>; filter_b?: Record<string, unknown>; topic?: string },
    @Headers() headers: Headers_ = {},
  ) {
    requireSubmitter(headers);
    if (!body?.label_a?.trim()) throw new BadRequestException({ error: 'label_a_required' });
    if (!body?.label_b?.trim()) throw new BadRequestException({ error: 'label_b_required' });
    if (!body?.topic?.trim()) throw new BadRequestException({ error: 'topic_required' });
    const provisions = await loadProvisions();
    let client: OllamaClient;
    try { client = new OllamaClient(); } catch (e) { if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, 503); throw e; }
    try {
      return await runCompare(client, body.label_a.trim(), body.label_b.trim(), body.filter_a ?? {}, body.filter_b ?? {}, body.topic.trim(), provisions);
    } catch (e) {
      if (e instanceof ModelUnavailable) throw new HttpException({ error: e.code, detail: e.message }, e.code === 'model_output_invalid' ? 502 : 503);
      throw e;
    }
  }

  /** Checks the citations against the corpus. A pass queues the finding for human review. */
  @Post('findings/:id/validate')
  async validate(@Param('id') id: string, @Headers() headers: Headers_ = {}, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const actorId = isServiceCall(headers) ? null : userId || null;
    return validateFinding(org, id, actorId);
  }

  /** Replaces the content of a finding that needs changes. It returns to DETECTED and must be validated again. */
  @Post('findings/:id/revise')
  async revise(
    @Param('id') id: string,
    @Body() body: { title?: string; summary?: string; citations?: Citation[] },
    @Headers() headers: Headers_ = {},
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const actorId = isServiceCall(headers) ? null : userId || null;
    const set: Record<string, unknown> = { validation: '{}' };
    if (body?.title?.trim()) set.title = body.title.trim();
    if (body?.summary !== undefined) set.summary = body.summary;
    if (body?.citations) set.citations = JSON.stringify(body.citations);
    const moved = await moveFinding(org, id, 'DETECTED', 'SUBMITTER', actorId, 'revised after a refinement request', { set });
    return { id, status: moved.to };
  }

  /** The human decision. Only HITL_PENDING can be decided, only by a named reviewer. */
  @Post('findings/:id/hitl')
  async hitl(
    @Param('id') findingId: string,
    @Body() body: { action: string; notes?: string },
    @Headers() headers: Headers_ = {},
    @Headers('x-org-id') orgId?: string,
  ) {
    const reviewer = await requireNamedReviewer(headers);
    const to = HITL_ACTIONS[body?.action];
    if (!to) throw new BadRequestException({ error: 'invalid_action', valid: Object.keys(HITL_ACTIONS) });
    if (to !== 'APPROVED' && !body.notes?.trim()) throw new BadRequestException({ error: 'notes_required', detail: 'a rejection or refinement request states its reasons' });
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const mfaAt = first(headers['x-mfa-verified-at']);
    if (!mfaAt) throw new ForbiddenException({ error: 'mfa_time_missing', detail: 'a decision records when MFA was verified' });
    const moved = await moveFinding(org, findingId, to, 'REVIEWER', reviewer, body.notes?.trim() || 'approved', {
      after: (client) => client.query(
        `INSERT INTO reglens_review_events (id, org_id, finding_id, decision_code, reason, decided_by_user_id, mfa_verified_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [randomUUID(), org, findingId, to, body.notes?.trim() || 'approved', reviewer, mfaAt],
      ).then(() => undefined),
    });
    return { finding_id: moved.id, run_id: moved.run_id, status: moved.to, action: body.action };
  }

  /** Publishes an APPROVED finding. A named reviewer with fresh MFA, never a service. */
  @Post('findings/:id/publish')
  async publish(@Param('id') findingId: string, @Headers() headers: Headers_ = {}, @Headers('x-org-id') orgId?: string) {
    const reviewer = await requireNamedReviewer(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const moved = await moveFinding(org, findingId, 'PUBLISHED', 'REVIEWER', reviewer, 'published after human approval', {
      after: (client) => client.query(
        `INSERT INTO reglens_publication_events (id, org_id, finding_id, approved_by_user_id, publication_ref)
         VALUES ($1, $2, $3, $4, $5)`,
        [randomUUID(), org, findingId, reviewer, `published ${new Date().toISOString()}`],
      ).then(() => undefined),
    });
    return { id: moved.id, status: moved.to };
  }

  @Post('findings/:id/archive')
  async archive(@Param('id') findingId: string, @Body() body: { reason?: string }, @Headers() headers: Headers_ = {}, @Headers('x-org-id') orgId?: string) {
    const reviewer = await requireNamedReviewer(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const moved = await moveFinding(org, findingId, 'ARCHIVED', 'REVIEWER', reviewer, body?.reason?.trim() || 'archived');
    return { id: moved.id, status: moved.to };
  }

  /**
   * Published findings are the only ones a signed-in user can read. A published finding is public
   * (docs/DATABASE.md data classification): the platform operator's published findings are visible
   * to every signed-in organisation, and another organisation's published findings only to itself.
   * Review notes and reviewer identity are never returned here.
   */
  @Get('findings/published')
  async published(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT f.id, f.run_id, f.finding_type_code, f.title, f.summary, f.citations, p.created_at AS published_at
       FROM reglens_findings f JOIN reglens_publication_events p ON p.finding_id = f.id AND p.org_id = f.org_id
       WHERE f.org_id IN ($1, $2) AND f.status = 'PUBLISHED' AND f.deleted_at IS NULL
       ORDER BY p.created_at DESC LIMIT 100`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, PLATFORM_OPERATOR_ORG_ID],
    );
    return { findings: rows };
  }

  @Get('runs')
  async listRuns(@Headers('x-org-id') orgId?: string, @Headers() headers: Headers_ = {}) {
    requireReviewerRole(headers);
    const { rows } = await getPool().query(
      `SELECT r.id, g.code AS regulator_code, r.mode_code, r.status, r.query_text, r.coverage, r.created_at
       FROM reglens_runs r LEFT JOIN regulators g ON g.id = r.regulator_id
       WHERE r.org_id = $1 AND r.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 50`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { runs: rows };
  }

  @Get('runs/:id')
  async getRun(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Headers_ = {}) {
    requireReviewerRole(headers);
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const run = await pool.query(
      `SELECT r.id, r.org_id, g.code AS regulator_code, r.mode_code, r.status, r.query_text, r.coverage, r.metadata, r.created_at, r.updated_at
       FROM reglens_runs r LEFT JOIN regulators g ON g.id = r.regulator_id
       WHERE r.id = $1 AND r.org_id = $2 AND r.deleted_at IS NULL`,
      [id, org],
    );
    if (run.rowCount === 0) throw new NotFoundException({ error: 'run_not_found' });
    const findings = await pool.query(
      `SELECT f.id, f.finding_type_code, f.title, f.summary, f.confidence, f.citations, f.status, f.validation,
              rv.reason AS review_notes, rv.decided_by_user_id AS reviewed_by_user_id, rv.created_at AS reviewed_at,
              pb.created_at AS published_at, f.created_at
       FROM reglens_findings f
       LEFT JOIN LATERAL (SELECT reason, decided_by_user_id, created_at FROM reglens_review_events e
                          WHERE e.finding_id = f.id AND e.org_id = f.org_id ORDER BY e.created_at DESC LIMIT 1) rv ON true
       LEFT JOIN reglens_publication_events pb ON pb.finding_id = f.id AND pb.org_id = f.org_id
       WHERE f.run_id = $1 AND f.org_id = $2 AND f.deleted_at IS NULL ORDER BY f.created_at`,
      [id, org],
    );
    return { ...run.rows[0], findings: findings.rows };
  }
}

/** Citable regulatory corpus (0080). Seeded only with documents read in full; each row
 *  records the sha256 of the source file. Short excerpts, not full text. */
@Controller('corpus')
class CorpusController {
  @Get('instruments')
  async instruments(@Query('issuer') issuer?: string) {
    const { rows } = await getPool().query(
      `SELECT id, code, title, issuer_code, instrument_type_code, gazette_reference, effective_date,
              in_force, source_file_sha256, note
       FROM reglens_instruments
       WHERE org_id = $1 AND deleted_at IS NULL ${issuer ? 'AND issuer_code = $2' : ''}
       ORDER BY effective_date NULLS LAST, code`,
      issuer ? [PLATFORM_OPERATOR_ORG_ID, issuer] : [PLATFORM_OPERATOR_ORG_ID],
    );
    return { instruments: rows };
  }

  @Get('provisions')
  async provisions(@Query('instrument') instrument?: string, @Query('citation') citation?: string) {
    const params: string[] = [PLATFORM_OPERATOR_ORG_ID];
    const clauses = ['p.org_id = $1', 'p.deleted_at IS NULL'];
    if (instrument) {
      params.push(instrument);
      clauses.push(`i.code = $${params.length}`);
    }
    if (citation) {
      params.push(citation);
      clauses.push(`p.citation_code = $${params.length}`);
    }
    const { rows } = await getPool().query(
      `SELECT p.citation_code, p.provision_ref, p.summary, p.verbatim_excerpt,
              i.code AS instrument_code, i.title AS instrument_title, i.in_force
       FROM reglens_provisions p JOIN reglens_instruments i ON i.id = p.instrument_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY i.code, p.citation_code`,
      params,
    );
    return { provisions: rows };
  }

  @Post('quality-metrics')
  async createQualityMetric(@Body() body: { runId?: string; metricCode?: string; metricValue?: number; payload?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.metricCode?.trim()) return { error: 'metric_code_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reglens_quality_metrics (id, org_id, run_id, metric_code, metric_value, payload) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, org, body.runId || null, body.metricCode.trim().toUpperCase(), body.metricValue ?? null, body.payload || {}],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('quality-metrics')
  async listQualityMetrics(@Query('runId') runId?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const params: unknown[] = [org];
    let sql = `SELECT id, run_id, metric_code, metric_value, payload, captured_at FROM reglens_quality_metrics WHERE org_id = $1 AND deleted_at IS NULL`;
    if (runId) {
      params.push(runId);
      sql += ` AND run_id = $${params.length}`;
    }
    sql += ` ORDER BY captured_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { quality_metrics: rows };
  }

  @Post('bias-audit-results')
  async createBiasAuditResult(@Body() body: { runId?: string; findingCode?: string; result?: string; payload?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.findingCode?.trim() || !body?.result?.trim()) return { error: 'finding_code_and_result_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reglens_bias_audit_results (id, org_id, run_id, finding_code, result, payload) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, org, body.runId || null, body.findingCode.trim().toUpperCase(), body.result.trim().toUpperCase(), body.payload || {}],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('bias-audit-results')
  async listBiasAuditResults(@Query('runId') runId?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const params: unknown[] = [org];
    let sql = `SELECT id, run_id, finding_code, result, payload, captured_at FROM reglens_bias_audit_results WHERE org_id = $1 AND deleted_at IS NULL`;
    if (runId) {
      params.push(runId);
      sql += ` AND run_id = $${params.length}`;
    }
    sql += ` ORDER BY captured_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { bias_audit_results: rows };
  }
}

@Module({ controllers: [AppController, CorpusController] })
class AppModule {}

const logger = createLogger('reglens-service');

async function bootstrap() {
  enforceBootGuard('reglens-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new DatabaseErrorFilter()); // a malformed id is a 400, an unreachable upstream a 503, never an unhandled 500
  hardenService(app, 'reglens-service');
  app.enableCors(corsOptions());
  const tenant = createTenantMiddleware();
  // The analysis service carries the service token. Everyone else needs a tenant session.
  app.use((req: any, res: any, next: any) => (isServiceCall(req.headers) ? next() : tenant(req, res, next)));
  const port = Number(process.env.PORT) || 3021;
  await app.listen(port, '0.0.0.0');
  logger.info('listening', { port: port });
}
bootstrap();
