import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Headers, Module, NotFoundException, Param, Post } from '@nestjs/common';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard, headerTrustAllowed, isServiceCall } from '@buffrsandbox/auth';
import { decisionGate, getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { decideDeathEvent, hashNationalId, matchOutcome, reviewStateOf, stateAfterMatch, type DeathEvent, type DeathReview, type MatchResult } from './rules';

/**
 * Simulation of a national population register: subjects registered by a hash of their identity number, match requests that answer
 * MATCHED, NOT_FOUND, PENDING, STALE or DECEASED_FLAGGED, and the death-review trail (signal, then confirmed or disputed by a named
 * operator with notes). Synthetic subjects only. No claim of integration with any government register is made anywhere.
 * Owns: nprs_identity_records and its status log, nprs_match_events, nprs_death_signal_events.
 * Deterministic faults: header x-nprs-fault with a code from the type_definition domain nprs_fault_mode.
 */
const SERVICE_NAME = 'nprs-simulator-service';
const PEPPER = process.env.NPRS_ID_PEPPER || 'sandbox-synthetic-pepper';
type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function inTransaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
  const db = await getPool().connect();
  try {
    await db.query('BEGIN');
    const out = await work(db);
    await db.query('COMMIT');
    return out;
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}

async function staleAfterDays(): Promise<number> {
  const { rows } = await getPool().query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'nprs_policy' AND code = 'STALE_AFTER_DAYS' AND active = true`);
  const n = Number(rows[0]?.v);
  return Number.isFinite(n) && n > 0 ? n : 180;
}

async function latestDeath(org: string, recordId: string): Promise<DeathEvent | null> {
  const { rows } = await getPool().query(
    `SELECT event_type_code FROM nprs_death_signal_events WHERE org_id = $1 AND nprs_identity_record_id = $2 ORDER BY signalled_at DESC, created_at DESC LIMIT 1`,
    [org, recordId],
  );
  return (rows[0]?.event_type_code as DeathEvent | undefined) ?? null;
}

async function recordOf(org: string, id: string) {
  const { rows } = await getPool().query(`SELECT id, synthetic_party_id, status, created_at FROM nprs_identity_records WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  if (!rows[0]) throw new NotFoundException({ error: 'subject_not_found' });
  return rows[0] as { id: string; synthetic_party_id: string; status: string; created_at: Date };
}

async function setStatus(db: PoolClient, org: string, id: string, from: string, to: string, reason: string, userId: string | null) {
  if (from === to) return;
  await db.query(`UPDATE nprs_identity_records SET status = $3, updated_at = now() WHERE id = $1 AND org_id = $2`, [id, org, to]);
  await db.query(
    `INSERT INTO nprs_identity_record_status_log (status_log_id, org_id, nprs_identity_record_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), org, id, from, to, reason, userId],
  );
}

/** A person, not a service, takes the decision, and with fresh MFA. */
async function namedOperator(headers: H): Promise<string> {
  if (isServiceCall(headers)) throw new ForbiddenException({ error: 'service_account_cannot_decide', detail: 'a death decision needs a named operator' });
  const gate = await decisionGate(getPool(), headers);
  if (gate) throw new ForbiddenException(gate);
  const user = first(headers['x-user-id']);
  // A verified session; or, only in the local demo mode with header trust switched on, the persona headers the console sends.
  const mode = first(headers['x-auth-trust-mode']);
  if (!user || !(mode === 'session' || (mode === 'header' && headerTrustAllowed()))) throw new ForbiddenException({ error: 'named_operator_required', detail: 'a verified session is required' });
  return user;
}

async function faultMode(headerValue?: string): Promise<{ code: string; result: MatchResult | null }> {
  if (!headerValue) return { code: 'NONE', result: null };
  const { rows } = await getPool().query(`SELECT code, metadata FROM type_definition WHERE domain = 'nprs_fault_mode' AND code = $1 AND active = true`, [headerValue.toUpperCase()]);
  if (!rows[0]) throw new BadRequestException({ error: 'unknown_fault_mode', code: headerValue });
  return { code: rows[0].code, result: (rows[0].metadata?.result as MatchResult | undefined) ?? null };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3052, role: 'population_register_simulation' };
  }

  /** Registers a synthetic subject. The identity number is hashed on arrival and never stored or echoed. */
  @Post('subjects')
  async register(@Body() body: { synthetic_party_id?: string; national_id?: string }, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID, @Headers('x-user-id') userId?: string) {
    if (!body?.synthetic_party_id || !body?.national_id?.trim()) throw new BadRequestException({ error: 'synthetic_party_id_and_national_id_required' });
    const hash = hashNationalId(body.national_id, PEPPER);
    const id = randomUUID();
    await inTransaction(async (db) => {
      await db.query(`INSERT INTO nprs_identity_records (id, org_id, synthetic_party_id, national_id_hash, status) VALUES ($1, $2, $3, $4, 'PENDING')`, [id, org, body.synthetic_party_id, hash]);
      await db.query(`INSERT INTO nprs_identity_record_status_log (status_log_id, org_id, nprs_identity_record_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'PENDING', 'registered', $4)`, [randomUUID(), org, id, userId ?? null]);
    });
    return { id, status: 'PENDING' };
  }

  @Get('subjects')
  async list(@Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    const { rows } = await getPool().query(
      `SELECT r.id, r.synthetic_party_id, r.status, r.created_at,
              (SELECT e.event_type_code FROM nprs_death_signal_events e WHERE e.org_id = r.org_id AND e.nprs_identity_record_id = r.id ORDER BY e.signalled_at DESC, e.created_at DESC LIMIT 1) AS latest_death_event
       FROM nprs_identity_records r WHERE r.org_id = $1 AND r.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 500`,
      [org],
    );
    return { subjects: rows.map((r) => ({ id: r.id, synthetic_party_id: r.synthetic_party_id, status: r.status, death_review_status: reviewStateOf(r.latest_death_event), created_at: r.created_at })) };
  }

  @Get('subjects/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    const rec = await recordOf(org, id);
    return { ...rec, death_review_status: reviewStateOf(await latestDeath(org, id)) };
  }

  /** A match request, as a relying party would make it. */
  @Post('match')
  async match(
    @Body() body: { national_id?: string; id_verification_request_id?: string }, @Headers('x-nprs-fault') fault: string | undefined,
    @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID, @Headers('x-user-id') userId?: string,
  ) {
    if (!body?.national_id?.trim()) throw new BadRequestException({ error: 'national_id_required' });
    const mode = await faultMode(fault);
    const hash = hashNationalId(body.national_id, PEPPER);
    const found = (await getPool().query(`SELECT id, status FROM nprs_identity_records WHERE org_id = $1 AND national_id_hash = $2 AND deleted_at IS NULL`, [org, hash])).rows[0] as { id: string; status: string } | undefined;
    if (!found) {
      // Nothing to attach an event to: an unknown subject leaves no record, which is also what a real register would give a prober.
      return { result: mode.result ?? 'NOT_FOUND', subject_ref: null, fault_mode: mode.code };
    }
    const review: DeathReview = reviewStateOf(await latestDeath(org, found.id));
    const last = (await getPool().query(`SELECT max(created_at) AS at FROM nprs_match_events WHERE org_id = $1 AND nprs_identity_record_id = $2 AND result_code = 'MATCHED'`, [org, found.id])).rows[0].at as Date | null;
    const result = mode.result ?? matchOutcome({ found: true, status: found.status, review, lastMatchedAt: last, staleAfterDays: await staleAfterDays() });
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO nprs_match_events (id, org_id, nprs_identity_record_id, id_verification_request_id, result_code) VALUES ($1, $2, $3, $4, $5)`,
        [randomUUID(), org, found.id, body.id_verification_request_id ?? null, result],
      );
      await setStatus(db, org, found.id, found.status, stateAfterMatch(found.status, result), `match answered ${result}`, userId ?? null);
    });
    const now = (await recordOf(org, found.id)).status;
    return { result, subject_ref: found.id, status: now, death_review_status: review, fault_mode: mode.code };
  }

  /** A death signal opens a review. Payments are held (see proof-of-life-service) until an operator decides. */
  @Post('subjects/:id/death-signal')
  async signal(@Param('id') id: string, @Body() body: { source_code?: string; note?: string }, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID, @Headers('x-user-id') userId?: string) {
    const rec = await recordOf(org, id);
    const source = body?.source_code ?? 'NPR_GATEWAY';
    const known = await getPool().query(`SELECT 1 FROM type_definition WHERE domain = 'nprs_death_source' AND code = $1 AND active = true`, [source]);
    if (known.rowCount === 0) throw new BadRequestException({ error: 'invalid_source_code' });
    const decision = decideDeathEvent('SIGNALLED', reviewStateOf(await latestDeath(org, id)));
    if (!decision.ok) throw new ConflictException({ error: decision.error });
    await recordAuditEvent({ orgId: org, eventType: 'NPRS_DEATH_SIGNAL', resourceType: 'nprs_identity_record', resourceId: id, payload: { source, status: rec.status } });
    await getPool().query(
      `INSERT INTO nprs_death_signal_events (id, org_id, nprs_identity_record_id, signalled_at, event_type_code, source_code, note) VALUES ($1, $2, $3, now(), 'SIGNALLED', $4, $5)`,
      [randomUUID(), org, id, source, body?.note ?? null],
    );
    return { subject_id: id, death_review_status: 'PENDING_REVIEW' };
  }

  @Post('subjects/:id/death-signal/confirm')
  async confirm(@Param('id') id: string, @Body() body: { notes?: string }, @Headers() headers: H) {
    return this.decide(id, 'CONFIRMED', body?.notes, headers);
  }

  @Post('subjects/:id/death-signal/dispute')
  async dispute(@Param('id') id: string, @Body() body: { notes?: string }, @Headers() headers: H) {
    return this.decide(id, 'DISPUTED', body?.notes, headers);
  }

  @Get('subjects/:id/events')
  async events(@Param('id') id: string, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    await recordOf(org, id);
    const [deaths, matches] = await Promise.all([
      getPool().query(`SELECT 'DEATH_' || event_type_code AS kind, signalled_at AS at, source_code, note, decided_by_user_id FROM nprs_death_signal_events WHERE org_id = $1 AND nprs_identity_record_id = $2`, [org, id]),
      getPool().query(`SELECT 'MATCH' AS kind, created_at AS at, result_code AS source_code, NULL AS note, NULL AS decided_by_user_id FROM nprs_match_events WHERE org_id = $1 AND nprs_identity_record_id = $2`, [org, id]),
    ]);
    return { events: [...deaths.rows, ...matches.rows].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()) };
  }

  /** Marks matches older than the policy period STALE. Run by an operator job or on demand with a service token. */
  @Post('maintenance/mark-stale')
  async markStale(@Headers() headers: H, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    const days = await staleAfterDays();
    const due = await getPool().query(
      `SELECT r.id FROM nprs_identity_records r WHERE r.org_id = $1 AND r.status = 'MATCHED' AND r.deleted_at IS NULL
         AND COALESCE((SELECT max(m.created_at) FROM nprs_match_events m WHERE m.org_id = r.org_id AND m.nprs_identity_record_id = r.id AND m.result_code = 'MATCHED'), r.created_at) < now() - make_interval(days => $2)`,
      [org, days],
    );
    for (const r of due.rows) await inTransaction((db) => setStatus(db, org, r.id, 'MATCHED', 'STALE', `no successful match in ${days} days`, null));
    return { marked_stale: due.rows.map((r) => r.id) };
  }

  /** Confirm or dispute. Audit first: if the audit service is down nothing changes. */
  private async decide(id: string, action: 'CONFIRMED' | 'DISPUTED', notes: string | undefined, headers: H) {
    const user = await namedOperator(headers);
    const org = first(headers['x-org-id']) ?? PLATFORM_OPERATOR_ORG_ID;
    if (!notes?.trim()) throw new BadRequestException({ error: 'resolution_notes_required', detail: `resolution notes are required to ${action === 'CONFIRMED' ? 'confirm a death' : 'dispute a death signal'}` });
    const rec = await recordOf(org, id);
    const decision = decideDeathEvent(action, reviewStateOf(await latestDeath(org, id)));
    if (!decision.ok) throw new ConflictException({ error: decision.error });
    const to = action === 'CONFIRMED' ? 'DECEASED' : 'DISPUTED';
    await recordAuditEvent({ orgId: org, eventType: 'NPRS_DEATH_DECISION', resourceType: 'nprs_identity_record', resourceId: id, payload: { action, old_status: rec.status, new_status: to, decided_by: user, notes } });
    await inTransaction(async (db) => {
      await db.query(
        `INSERT INTO nprs_death_signal_events (id, org_id, nprs_identity_record_id, signalled_at, event_type_code, note, decided_by_user_id) VALUES ($1, $2, $3, now(), $4, $5, $6)`,
        [randomUUID(), org, id, action, notes.trim(), user],
      );
      await setStatus(db, org, id, rec.status, to, notes.trim(), user);
    });
    return { subject_id: id, death_review_status: action, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard(SERVICE_NAME, ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'nprs-simulator-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3052, '0.0.0.0');
  console.log('nprs-simulator-service listening on 3052');
}
bootstrap();
