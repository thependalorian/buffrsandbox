import { corsOptions, createTenantMiddleware, enforceBootGuard, isServiceCall, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, Controller, Get, Post, Body, Headers, Query, Module, UnauthorizedException } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'audit-service', port: 3012 };
  }

  @Post('events')
  async append(
    @Body()
    body: {
      event_type: string;
      actor_user_id?: string;
      resource_type?: string;
      resource_id?: string;
      payload?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-auth-trust-mode') authTrustMode?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    // Appending is a service-to-service action. A user session may read the trail, never write it.
    if (!isServiceCall(headers)) {
      throw new UnauthorizedException({ error: 'service_token_required' });
    }
    if (typeof body?.event_type !== 'string' || body.event_type.trim() === '') throw new BadRequestException({ error: 'event_type_required' });
    if (orgId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orgId)) throw new BadRequestException({ error: 'org_id_invalid' });
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    // A9/N96: which credential type authenticated the actor whose action this audit
    // row records — set by @buffrsandbox/auth's createTenantMiddleware on money-path
    // services ("session" | "header" | "operator_fallback"); NULL means this event
    // came from a service that doesn't run that middleware (pre-auth by omission,
    // same honest default used everywhere else in this sandbox).
    const authMethod = authTrustMode || null;
    const last = await pool.query(
      `SELECT immutable_signature FROM audit_events WHERE org_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [org],
    );
    const previousSignature: string | null = last.rows[0]?.immutable_signature || null;
    const id = randomUUID();
    const payload = body.payload || {};
    const signaturePayload = JSON.stringify({
      id,
      org,
      event_type: body.event_type,
      resource_type: body.resource_type || null,
      resource_id: body.resource_id || null,
      payload,
      previous_signature: previousSignature,
    });
    const immutableSignature = createHash('sha256').update(signaturePayload).digest('hex');

    await pool.query(
      `INSERT INTO audit_events
         (id, org_id, event_type, actor_user_id, resource_type, resource_id, payload, previous_signature, immutable_signature, auth_method)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        org,
        body.event_type,
        body.actor_user_id || null,
        body.resource_type || null,
        body.resource_id || null,
        JSON.stringify(payload),
        previousSignature,
        immutableSignature,
        authMethod,
      ],
    );
    return {
      id,
      org_id: org,
      event_type: body.event_type,
      immutable_signature: immutableSignature,
      previous_signature: previousSignature,
      auth_method: authMethod,
    };
  }

  // Date-range filter + real offset pagination (docs/DESIGN_SYSTEM.md Section
  // 6 Phase 1: this page's own "7-year retention" claim implies a volume the
  // previous single-fetch-all-events LIMIT 200 approach couldn't actually
  // handle -- closed 2026-09-09). `from`/`to` are inclusive ISO-8601
  // timestamps; `limit` capped at 100 per page per common audit-log UI
  // convention, `offset` for simple page-forward/back (cursor-based paging
  // is the more scalable pattern but a bigger change than this table needs
  // today at sandbox seed volumes -- offset is honest and correct here).
  @Get('events')
  async list(
    @Query('event_type') eventType?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limitParam?: string,
    @Query('offset') offsetParam?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const limit = Math.min(Math.max(Number(limitParam) || 50, 1), 100);
    const offset = Math.max(Number(offsetParam) || 0, 0);

    const clauses = ['org_id = $1'];
    const params: Array<string | number> = [org];
    if (eventType) {
      params.push(eventType);
      clauses.push(`event_type = $${params.length}`);
    }
    if (from) {
      params.push(from);
      clauses.push(`created_at >= $${params.length}`);
    }
    if (to) {
      params.push(to);
      clauses.push(`created_at <= $${params.length}`);
    }
    const where = clauses.join(' AND ');

    const countResult = await pool.query(
      `SELECT count(*)::int AS total FROM audit_events WHERE ${where}`,
      params,
    );
    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT id, event_type, actor_user_id, resource_type, resource_id, payload,
              previous_signature, immutable_signature, auth_method, created_at
       FROM audit_events WHERE ${where}
       ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return {
      org_id: org,
      events: rows,
      retention_years: 7,
      total: countResult.rows[0]?.total ?? rows.length,
      limit,
      offset,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('audit-service');

async function bootstrap() {
  enforceBootGuard('audit-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new DatabaseErrorFilter()); // a malformed id is a 400, an unreachable upstream a 503, never an unhandled 500
  hardenService(app, 'audit-service');
  app.enableCors(corsOptions());
  const tenant = createTenantMiddleware();
  // Internal writers carry the service token; every other caller needs a tenant session.
  app.use((req: any, res: any, next: any) => (isServiceCall(req.headers) ? next() : tenant(req, res, next)));
  await app.listen(Number(process.env.PORT) || 3012, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3012 });
}
bootstrap();
