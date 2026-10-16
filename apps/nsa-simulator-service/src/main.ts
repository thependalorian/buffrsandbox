import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, Body, Controller, Get, Headers, Module, NotFoundException, Param, Post, Query, ServiceUnavailableException } from '@nestjs/common';
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard, serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createHash } from 'node:crypto';

/**
 * Simulation of a national statistics agency: the 2023 census geography (14 regions, 121 constituencies) as reference data,
 * region and constituency validation for addresses, and population statistics returns signed by key management so a recipient can
 * check them. The reference data belongs to the platform operator organisation and is readable by every tenant.
 * Owns: geo_units. The dataset, its sources and its known discrepancy are in the geo_dataset configuration row.
 * No claim of integration with any statistics agency is made anywhere.
 */
const SERVICE_NAME = 'nsa-simulator-service';
const UPSTREAM_KEYS = process.env.UPSTREAM_KEYS || 'http://127.0.0.1:3050';
const PURPOSE = 'STATISTICS_RETURN';
const REF_ORG = PLATFORM_OPERATOR_ORG_ID;
const headers = { 'content-type': 'application/json', 'x-org-id': REF_ORG };
const UNIT_TYPES = ['REGION', 'CONSTITUENCY'];

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

let keyReady = false;
async function ensureKey() {
  if (keyReady) return;
  const r = await serviceJson<{ error?: string }>(`${UPSTREAM_KEYS}/keys/ensure`, { method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE }) });
  if (!r.ok || r.data?.error) throw new ServiceUnavailableException({ error: 'key_management_unavailable', detail: r.data?.error ?? String(r.status) });
  keyReady = true;
}

async function dataset() {
  const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'geo_dataset' AND active = true ORDER BY sort_order LIMIT 1`);
  if (!rows[0]) throw new NotFoundException({ error: 'dataset_not_loaded' });
  return { version: rows[0].code as string, label: rows[0].label as string, ...(rows[0].metadata as { census_vintage: string; [k: string]: unknown }) };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3053, role: 'statistics_simulation' };
  }

  @Get('geo/dataset')
  async geoDataset() {
    return dataset();
  }

  @Get('geo/units')
  async units(@Query('type') type?: string, @Query('parent') parent?: string) {
    if (type && !UNIT_TYPES.includes(type)) throw new BadRequestException({ error: 'invalid_type', allowed: UNIT_TYPES });
    const { rows } = await getPool().query(
      `SELECT u.code, u.name, u.unit_type_code, u.census_year, u.population, p.code AS parent_code
       FROM geo_units u LEFT JOIN geo_units p ON p.id = u.parent_id AND p.org_id = u.org_id
       WHERE u.org_id = $1 AND u.deleted_at IS NULL AND ($2::text IS NULL OR u.unit_type_code = $2) AND ($3::text IS NULL OR p.code = $3)
       ORDER BY u.unit_type_code, u.code`,
      [REF_ORG, type ?? null, parent ?? null],
    );
    return { units: rows };
  }

  @Get('geo/units/:code')
  async unit(@Param('code') code: string) {
    const { rows } = await getPool().query(
      `SELECT u.id, u.code, u.name, u.unit_type_code, u.census_year, u.population, p.code AS parent_code, p.name AS parent_name
       FROM geo_units u LEFT JOIN geo_units p ON p.id = u.parent_id AND p.org_id = u.org_id
       WHERE u.org_id = $1 AND u.code = $2 AND u.deleted_at IS NULL`,
      [REF_ORG, code],
    );
    if (!rows[0]) throw new NotFoundException({ error: 'unit_not_found' });
    const children = await getPool().query(`SELECT code, name, population FROM geo_units WHERE org_id = $1 AND parent_id = $2 AND deleted_at IS NULL ORDER BY code`, [REF_ORG, rows[0].id]);
    const national = (await getPool().query(`SELECT sum(population)::bigint AS n FROM geo_units WHERE org_id = $1 AND unit_type_code = 'REGION' AND deleted_at IS NULL`, [REF_ORG])).rows[0].n;
    const { id: _id, ...unit } = rows[0];
    return { ...unit, share_of_national_population_pct: Math.round((Number(rows[0].population) / Number(national)) * 10000) / 100, constituencies: children.rows };
  }

  /** Does this constituency belong to this region? Used to check the address a person gives when verifying identity. */
  @Post('geo/validate')
  async validate(@Body() body: { region_code?: string; constituency_code?: string }) {
    if (!body?.region_code || !body?.constituency_code) throw new BadRequestException({ error: 'region_code_and_constituency_code_required' });
    const { rows } = await getPool().query(
      `SELECT c.code AS constituency, c.name AS constituency_name, r.code AS region, r.name AS region_name
       FROM geo_units c JOIN geo_units r ON r.id = c.parent_id AND r.org_id = c.org_id
       WHERE c.org_id = $1 AND c.code = $2 AND c.unit_type_code = 'CONSTITUENCY' AND c.deleted_at IS NULL`,
      [REF_ORG, body.constituency_code],
    );
    const region = (await getPool().query(`SELECT 1 FROM geo_units WHERE org_id = $1 AND code = $2 AND unit_type_code = 'REGION' AND deleted_at IS NULL`, [REF_ORG, body.region_code])).rowCount;
    if (!rows[0]) return { valid: false, reason: 'unknown_constituency' };
    if (!region) return { valid: false, reason: 'unknown_region' };
    if (rows[0].region !== body.region_code) return { valid: false, reason: 'constituency_not_in_region', constituency_region: rows[0].region };
    return { valid: true, region: { code: rows[0].region, name: rows[0].region_name }, constituency: { code: rows[0].constituency, name: rows[0].constituency_name } };
  }

  /** Population by region with the national total, from the loaded census. */
  @Get('statistics/population')
  async population() {
    return this.build();
  }

  /** The same statistics as a return: canonical content, its hash, and a signature made by key management. */
  @Get('statistics/returns/population')
  async signedReturn() {
    await ensureKey();
    const body = await this.build();
    const text = canonical(body);
    const signed = await serviceJson<{ signature?: string; key_version?: number; error?: string }>(`${UPSTREAM_KEYS}/sign`, {
      method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE, message_b64: Buffer.from(text).toString('base64'), context: 'population' }),
    });
    if (!signed.data?.signature) throw new ServiceUnavailableException({ error: 'signing_unavailable', detail: signed.data?.error ?? String(signed.status) });
    return { return_type: 'POPULATION_BY_REGION', generated_at: new Date().toISOString(), body, content_hash: createHash('sha256').update(text).digest('hex'), signature: signed.data.signature, signing_key_version: signed.data.key_version };
  }

  @Post('statistics/returns/verify')
  async verify(@Body() body: { body?: unknown; signature?: string }) {
    if (!body?.body || !body?.signature) throw new BadRequestException({ error: 'body_and_signature_required' });
    await ensureKey();
    const r = await serviceJson<{ valid?: boolean; key_version?: number; error?: string }>(`${UPSTREAM_KEYS}/verify`, {
      method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE, message_b64: Buffer.from(canonical(body.body)).toString('base64'), signature: body.signature, context: 'population' }),
    });
    return { valid: r.data?.valid === true, signing_key_version: r.data?.key_version ?? null };
  }

  private async build() {
    const ds = await dataset();
    const regions = (await getPool().query(`SELECT code, name, population FROM geo_units WHERE org_id = $1 AND unit_type_code = 'REGION' AND deleted_at IS NULL ORDER BY code`, [REF_ORG])).rows;
    const constituencies = (await getPool().query(`SELECT count(*)::int AS n FROM geo_units WHERE org_id = $1 AND unit_type_code = 'CONSTITUENCY' AND deleted_at IS NULL`, [REF_ORG])).rows[0].n;
    const total = regions.reduce((n, r) => n + Number(r.population), 0);
    return {
      dataset: ds.version, census_vintage: ds.census_vintage, national_population: total, region_count: regions.length, constituency_count: constituencies,
      regions: regions.map((r) => ({ code: r.code, name: r.name, population: Number(r.population) })),
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard(SERVICE_NAME, ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'nsa-simulator-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3053, '0.0.0.0');
  console.log('nsa-simulator-service listening on 3053');
}
bootstrap();
