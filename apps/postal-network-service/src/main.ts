import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

/** Synthetic postal network data. Invented operators, service points and hubs. No live NamPost, CRAN or customs connection. */
const SERVICE_NAME = 'postal-network-service';
const PORT = 3067;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real postal network and not evidence of a postal licence.';
const REGISTRY_ORG = PLATFORM_OPERATOR_ORG_ID;
const CALLER_ROLES = ['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER'];
const SIM_ROLES = new Set(CALLER_ROLES);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const sim = <T extends object>(body: T) => ({ ...body, simulation: true, simulation_note: SIMULATION_NOTE });
const fail = (status: number, error: string, extra: object = {}) => new HttpException({ error, ...extra }, status);

function allow(headers: H): boolean {
  if (isServiceCall(headers)) return true;
  const role = first(headers['x-member-role']);
  if (role && SIM_ROLES.has(role)) return true;
  return false;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_postal_network' });
  }

  // --- operators ---
  @Get('postal-operators')
  async listOperators(@Headers() headers: H, @Query('operator_type_code') type?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, operator_ref, name, operator_type_code, licence_ref, region_code, status, created_at FROM postal_operators WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR operator_type_code=$2) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, type || null],
    );
    return sim({ operators: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('postal-operators')
  async createOperator(@Body() body: { operator_ref?: string; name?: string; operator_type_code?: string; licence_ref?: string; region_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.operator_ref || '').trim();
    const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'operator_ref_required');
    if (!name) throw fail(400, 'name_required');
    const type = (body?.operator_type_code || 'DESIGNATED_POSTAL_OPERATOR').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO postal_operators (id, org_id, operator_ref, name, operator_type_code, licence_ref, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8)`,
      [id, REGISTRY_ORG, ref, name, type, body?.licence_ref || null, body?.region_code || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO postal_operator_status_log (status_log_id, org_id, postal_operator_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, operator_ref: ref, name, operator_type_code: type, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }

  // --- service points ---
  @Get('postal-service-points')
  async listServicePoints(@Headers() headers: H, @Query('point_type_code') type?: string, @Query('region_code') region?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, point_ref, name, point_type_code, operator_id, address, region_code, status, created_at FROM postal_service_points WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR point_type_code=$2) AND ($3::text IS NULL OR region_code=$3) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, type || null, region || null],
    );
    return sim({ service_points: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('postal-service-points')
  async createServicePoint(@Body() body: { point_ref?: string; name?: string; point_type_code?: string; operator_id?: string; address?: string; region_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.point_ref || '').trim();
    const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'point_ref_required');
    if (!name) throw fail(400, 'name_required');
    const type = (body?.point_type_code || 'POST_OFFICE').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO postal_service_points (id, org_id, point_ref, name, point_type_code, operator_id, address, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6::uuid,$7,$8,'ACTIVE',$9)`,
      [id, REGISTRY_ORG, ref, name, type, (body?.operator_id && UUID.test(body.operator_id)) ? body.operator_id : null, body?.address || null, body?.region_code || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO postal_service_point_status_log (status_log_id, org_id, postal_service_point_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, point_ref: ref, name, point_type_code: type, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }

  // --- hubs ---
  @Get('postal-hubs')
  async listHubs(@Headers() headers: H, @Query('hub_type_code') type?: string, @Query('region_code') region?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, hub_ref, name, hub_type_code, operator_id, region_code, status, created_at FROM postal_hubs WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR hub_type_code=$2) AND ($3::text IS NULL OR region_code=$3) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, type || null, region || null],
    );
    return sim({ hubs: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('postal-hubs')
  async createHub(@Body() body: { hub_ref?: string; name?: string; hub_type_code?: string; operator_id?: string; region_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.hub_ref || '').trim();
    const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'hub_ref_required');
    if (!name) throw fail(400, 'name_required');
    const type = (body?.hub_type_code || 'SORTING_CENTRE').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO postal_hubs (id, org_id, hub_ref, name, hub_type_code, operator_id, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6::uuid,$7,'ACTIVE',$8)`,
      [id, REGISTRY_ORG, ref, name, type, (body?.operator_id && UUID.test(body.operator_id)) ? body.operator_id : null, body?.region_code || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO postal_hub_status_log (status_log_id, org_id, postal_hub_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, hub_ref: ref, name, hub_type_code: type, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });