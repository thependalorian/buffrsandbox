import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Query, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Reference/test data for CRAN's Universal Service Fund tower rollout,
 * subsidy disbursement, and coverage-gap analytics -- sandbox stand-in only,
 * not live CRAN USF disbursement records. Owns: usf_towers,
 * usf_tower_status_log, usf_subsidy_disbursements,
 * usf_subsidy_disbursement_status_log, usf_coverage_gaps (0055).
 */
const SERVICE_NAME = 'infrastructure-service';

async function writeTowerStatusLog(
  orgId: string,
  towerId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO usf_tower_status_log
       (status_log_id, org_id, tower_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, towerId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3045 };
  }

  @Get('towers')
  async listTowers(
    @Query('region') region?: string,
    @Query('status') status?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const conditions = ['org_id = $1', 'deleted_at IS NULL'];
    const params: string[] = [org];
    if (region) {
      params.push(region);
      conditions.push(`region = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    const { rows } = await getPool().query(
      `SELECT id, tower_code, region, operator_name, tower_type, population_covered, status, commissioned_at
       FROM usf_towers WHERE ${conditions.join(' AND ')} ORDER BY region, tower_code`,
      params,
    );
    return { towers: rows };
  }

  @Post('towers')
  async createTower(
    @Body()
    body: {
      tower_code: string;
      region: string;
      operator_name?: string;
      tower_type?: string;
      population_covered?: number;
      coverage_radius_km?: number;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.tower_code || !body?.region) {
      return { error: 'tower_code_and_region_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO usf_towers
         (id, org_id, tower_code, region, operator_name, tower_type, population_covered, coverage_radius_km, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PLANNED')`,
      [
        id,
        org,
        body.tower_code,
        body.region,
        body.operator_name || null,
        body.tower_type || null,
        body.population_covered ?? null,
        body.coverage_radius_km ?? null,
      ],
    );
    await writeTowerStatusLog(org, id, null, 'PLANNED', 'tower_created');
    return { id, status: 'PLANNED' };
  }

  @Post('towers/:id/status')
  async updateTowerStatus(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM usf_towers WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'tower_not_found' };
    const commissionedAt = body.status === 'LIVE' ? new Date().toISOString() : null;
    await getPool().query(
      `UPDATE usf_towers
       SET status = $1, commissioned_at = COALESCE($2, commissioned_at), updated_at = now()
       WHERE id = $3 AND org_id = $4`,
      [body.status, commissionedAt, id, org],
    );
    await writeTowerStatusLog(org, id, current.rows[0].status, body.status, body.reason || 'status_update');
    return { id, status: body.status };
  }

  @Get('subsidies')
  async listSubsidies(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, tower_id, operator_name, amount, currency_code, status, disbursed_at
       FROM usf_subsidy_disbursements WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [org],
    );
    return { subsidies: rows };
  }

  @Post('subsidies')
  async createSubsidy(
    @Body()
    body: {
      tower_id?: string;
      operator_name: string;
      amount: number;
      currency_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.operator_name || !Number.isFinite(Number(body.amount))) {
      return { error: 'operator_name_and_amount_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO usf_subsidy_disbursements
         (id, org_id, tower_id, operator_name, amount, currency_code, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'APPROVED')`,
      [id, org, body.tower_id || null, body.operator_name, Number(body.amount).toFixed(2), body.currency_code || 'NAD'],
    );
    return { id, status: 'APPROVED' };
  }

  @Get('coverage-gaps')
  async listCoverageGaps(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, region, population, coverage_pct, gap_identified_at, notes
       FROM usf_coverage_gaps WHERE org_id = $1 ORDER BY coverage_pct ASC`,
      [org],
    );
    return { coverage_gaps: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('infrastructure-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'infrastructure-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3045, '0.0.0.0');
  console.log('infrastructure-service listening on 3045');
}
bootstrap();
