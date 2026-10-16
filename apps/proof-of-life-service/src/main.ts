import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { BadGatewayException, BadRequestException, Body, Controller, ForbiddenException, Get, Headers, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard, isServiceCall, serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createHash, randomUUID } from 'node:crypto';
import { computeLifeStatus, dueAt, paymentClearance, verificationTier, type Intervals, type LastPassed, type Method } from './rules';

/**
 * Proof of life for a simulated population register: repeated mobile and in-person checks keep a subject "alive" for the programmes that
 * pay them. Checks store a hash of the template, never the template. Periods are configuration (proof_of_life_method); life status is
 * computed from the latest passed check of each method and from the register's answer about the subject. The payment clearance gate is
 * what a programme calls before it pays. Owns: proof_of_life_checks and its status log. Reads the register over HTTP.
 */
const SERVICE_NAME = 'proof-of-life-service';
const UPSTREAM_NPRS = process.env.UPSTREAM_NPRS || 'http://127.0.0.1:3052';
type H = Record<string, string | string[] | undefined>;

async function intervals(): Promise<Intervals> {
  const { rows } = await getPool().query(`SELECT code, metadata->>'interval_days' AS d FROM type_definition WHERE domain = 'proof_of_life_method' AND active = true`);
  const out: Intervals = { MOBILE: 30, PHYSICAL: 90 };
  for (const r of rows) if (r.code in out && Number(r.d) > 0) out[r.code as Method] = Number(r.d);
  return out;
}

async function subject(org: string, id: string): Promise<{ status: string; death_review_status: string }> {
  const r = await serviceJson<{ status?: string; death_review_status?: string; error?: string }>(`${UPSTREAM_NPRS}/subjects/${id}`, { headers: { 'x-org-id': org } });
  if (r.status === 404) throw new NotFoundException({ error: 'subject_not_found' });
  if (!r.ok || !r.data?.status) throw new BadGatewayException({ error: 'register_unavailable' });
  return { status: r.data.status, death_review_status: r.data.death_review_status ?? 'NONE' };
}

async function lastPassed(org: string, id: string): Promise<LastPassed> {
  const { rows } = await getPool().query(
    `SELECT method_code, max(created_at) AS at FROM proof_of_life_checks WHERE org_id = $1 AND nprs_identity_record_id = $2 AND status = 'PASSED' AND deleted_at IS NULL GROUP BY method_code`,
    [org, id],
  );
  return Object.fromEntries(rows.map((r) => [r.method_code, r.at])) as LastPassed;
}

async function snapshot(org: string, id: string) {
  const [sub, last, iv] = await Promise.all([subject(org, id), lastPassed(org, id), intervals()]);
  const life = computeLifeStatus(sub.status === 'DECEASED' || sub.death_review_status === 'CONFIRMED', last, iv);
  return { sub, last, iv, life };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3054, role: 'proof_of_life_simulation' };
  }

  /** Records one check. The template is hashed on arrival; result PASS (default) or FAIL simulates the outcome. */
  @Post('checks')
  async check(@Body() body: { nprs_identity_record_id?: string; method_code?: string; template?: string; simulate_result?: string }, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID, @Headers('x-user-id') userId?: string) {
    if (!body?.nprs_identity_record_id || !body?.template) throw new BadRequestException({ error: 'nprs_identity_record_id_and_template_required' });
    const iv = await intervals();
    if (!body.method_code || !(body.method_code in iv)) throw new BadRequestException({ error: 'invalid_method_code', allowed: Object.keys(iv) });
    if (body.simulate_result && !['PASS', 'FAIL'].includes(body.simulate_result)) throw new BadRequestException({ error: 'simulate_result_must_be_PASS_or_FAIL' });
    const sub = await subject(org, body.nprs_identity_record_id);
    if (sub.status === 'DECEASED') throw new ForbiddenException({ error: 'subject_deceased' });
    const result = body.simulate_result === 'FAIL' ? 'FAILED' : 'PASSED';
    const id = randomUUID();
    const hash = createHash('sha256').update(body.template).digest('hex');
    const db = await getPool().connect();
    try {
      await db.query('BEGIN');
      await db.query(
        `INSERT INTO proof_of_life_checks (id, org_id, nprs_identity_record_id, method_code, template_hash, status) VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, org, body.nprs_identity_record_id, body.method_code, hash, result],
      );
      const log = (from: string | null, to: string, why: string) => db.query(
        `INSERT INTO proof_of_life_check_status_log (status_log_id, org_id, proof_of_life_check_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [randomUUID(), org, id, from, to, why, userId ?? null],
      );
      await log(null, 'PENDING', 'check received');
      await log('PENDING', result, result === 'PASSED' ? 'liveness confirmed' : 'liveness not confirmed');
      await db.query('COMMIT');
    } catch (e) {
      await db.query('ROLLBACK');
      throw e;
    } finally {
      db.release();
    }
    return { id, status: result, method_code: body.method_code };
  }

  @Get('checks')
  async list(@Query('subject') subjectId: string | undefined, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    const { rows } = await getPool().query(
      `SELECT id, nprs_identity_record_id, method_code, status, created_at FROM proof_of_life_checks
       WHERE org_id = $1 AND deleted_at IS NULL AND ($2::uuid IS NULL OR nprs_identity_record_id = $2) ORDER BY created_at DESC LIMIT 200`,
      [org, subjectId ?? null],
    );
    return { checks: rows };
  }

  @Get('subjects/:id/life-status')
  async lifeStatus(@Param('id') id: string, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    const { sub, last, iv, life } = await snapshot(org, id);
    const due = (m: Method) => dueAt(last[m], iv[m])?.toISOString() ?? null;
    return {
      subject_id: id, life_status: life, verification_tier: verificationTier(last), identity_status: sub.status, death_review_status: sub.death_review_status,
      last_passed: Object.fromEntries((Object.keys(iv) as Method[]).map((m) => [m, last[m]?.toISOString() ?? null])),
      next_due: Object.fromEntries((Object.keys(iv) as Method[]).map((m) => [m, due(m)])),
      period_days: iv,
    };
  }

  /** The gate a programme calls before paying: cleared, or every reason it is not. */
  @Get('subjects/:id/payment-clearance')
  async clearance(@Param('id') id: string, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    const { sub, life } = await snapshot(org, id);
    return { subject_id: id, life_status: life, ...paymentClearance({ identityStatus: sub.status, deathReview: sub.death_review_status, life }) };
  }

  /** Passed checks past their period become EXPIRED. Run by an operator job or on demand with a service token. */
  @Post('maintenance/expire-overdue')
  async expire(@Headers() headers: H, @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    const iv = await intervals();
    const expired: string[] = [];
    for (const [method, days] of Object.entries(iv)) {
      const due = await getPool().query(
        `UPDATE proof_of_life_checks SET status = 'EXPIRED', updated_at = now()
         WHERE org_id = $1 AND method_code = $2 AND status = 'PASSED' AND deleted_at IS NULL AND created_at < now() - make_interval(days => $3) RETURNING id`,
        [org, method, days],
      );
      for (const r of due.rows) {
        await getPool().query(
          `INSERT INTO proof_of_life_check_status_log (status_log_id, org_id, proof_of_life_check_id, old_status, new_status, reason) VALUES ($1, $2, $3, 'PASSED', 'EXPIRED', $4)`,
          [randomUUID(), org, r.id, `past its ${days}-day period`],
        );
        expired.push(r.id);
      }
    }
    return { expired };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard(SERVICE_NAME, ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'proof-of-life-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3054, '0.0.0.0');
  console.log('proof-of-life-service listening on 3054');
}
bootstrap();
