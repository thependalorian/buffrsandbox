import { corsOptions, createTenantMiddleware, enforceBootGuard, isServiceCall, roleViolation } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, ConflictException, Controller, ForbiddenException, Get, Post, Body, Param, Headers, Module, NotFoundException, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { decisionGate, getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';

/**
 * RegLens finding lifecycle (tables reglens_*, renamed from buffr_reglens_* by 0109). A finding moves DETECTED, MECHANICALLY_VALIDATED, HITL_PENDING,
 * then a named human decides APPROVED, REJECTED or REFINEMENT_REQUESTED, and only an APPROVED finding
 * can be PUBLISHED. The allowed moves and who may make them are configuration rows
 * (`reglens_finding_status`, migration 0094). Every move writes a status log row in the same
 * transaction, so a restart loses nothing. The detection engine itself is not built: findings arrive
 * from an analysis service (service token) or are recorded by a reviewer role.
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
      upstream_reference: '../reglens/reglens',
      built: {
        lifecycle: 'DETECTED, MECHANICALLY_VALIDATED, HITL_PENDING, APPROVED, REJECTED, REFINEMENT_REQUESTED, PUBLISHED, ARCHIVED',
        citation_check: 'every citation must exist in the corpus and contain the quoted text',
        human_decision: 'approve, reject or refine needs a named reviewer with fresh MFA; a service cannot decide or publish',
      },
      not_built: {
        detection_engine: 'triage, retrieval and detection from the upstream project. Findings are submitted with POST /runs/:id/findings by an analysis service or a reviewer role.',
        corpus_ingestion: 'the corpus holds only the documents seeded in migration 0080',
      },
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
    const runId = randomUUID();
    let regulatorId: string | null = null;
    if (body.regulator_code) {
      const reg = await pool.query(`SELECT id FROM regulators WHERE org_id = $1 AND code = $2 AND deleted_at IS NULL`, [PLATFORM_OPERATOR_ORG_ID, body.regulator_code]);
      if (reg.rowCount === 0) throw new BadRequestException({ error: 'regulator_not_found', code: body.regulator_code });
      regulatorId = reg.rows[0].id;
    }
    await pool.query(
      `INSERT INTO reglens_runs (id, org_id, regulator_id, mode_code, status, query_text, coverage, created_by_user_id)
       VALUES ($1, $2, $3, $4, 'PENDING', $5, $6::jsonb, $7)`,
      [runId, org, regulatorId, mode, body.query_text.trim(),
       JSON.stringify({ detection_engine: 'not built', findings_source: 'submitted' }),
       isServiceCall(headers) ? null : userId || null],
    );
    await pool.query(
      `INSERT INTO reglens_run_status_log (status_log_id, org_id, run_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'PENDING', 'run opened; no findings until one is submitted', $4)`,
      [randomUUID(), org, runId, isServiceCall(headers) ? null : userId || null],
    );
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
    const id = randomUUID();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO reglens_findings (id, org_id, run_id, finding_type_code, title, summary, confidence, citations, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, 'DETECTED')`,
        [id, org, runId, cls, body.title.trim(), body.summary ?? null, body.confidence ?? null, JSON.stringify(body.citations ?? [])],
      );
      await client.query(
        `INSERT INTO reglens_finding_status_log (status_log_id, org_id, finding_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1, $2, $3, NULL, 'DETECTED', $4, $5)`,
        [randomUUID(), org, id, isServiceCall(headers) ? 'submitted by an analysis service' : 'recorded by a reviewer role', actorId],
      );
      await syncRunStatus(client, org, runId, actorId);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return { id, run_id: runId, status: 'DETECTED' };
  }

  /** Checks the citations against the corpus. A pass queues the finding for human review. */
  @Post('findings/:id/validate')
  async validate(@Param('id') id: string, @Headers() headers: Headers_ = {}, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    requireSubmitter(headers);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const actorId = isServiceCall(headers) ? null : userId || null;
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
}

@Module({ controllers: [AppController, CorpusController] })
class AppModule {}

const logger = createLogger('reglens-service');

async function bootstrap() {
  enforceBootGuard('reglens-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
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
