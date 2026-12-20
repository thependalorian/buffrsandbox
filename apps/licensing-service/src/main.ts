import { startService } from '@buffrsandbox/service-kit';
import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall } from '@buffrsandbox/auth';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

const SERVICE_NAME = 'licensing-service';
const PORT = 3070;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real CRAN or regulator licensing system.';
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
const userOf = (h: H) => { const u = first(h['x-user-id']); return (u && UUID.test(u)) ? u : null; };

@Controller()
class AppController {
  @Get('health') health() { return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_licensing' }); }

  @Get('licences') async list(@Headers() h: H, @Query('status') status?: string) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, licence_ref, operator_name, licence_type, status, issued_at, expires_at, created_at FROM licences WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY operator_name LIMIT 500`, [REGISTRY_ORG, status || null]);
    return sim({ licences: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('licences') async create(@Body() b: { licence_ref?: string; operator_name?: string; licence_type?: string; issued_at?: string; expires_at?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.licence_ref || '').trim(); if (!ref) throw fail(400, 'licence_ref_required');
    const name = (b?.operator_name || '').trim(); if (!name) throw fail(400, 'operator_name_required');
    const type = (b?.licence_type || 'POSTAL_COURIER').trim().toUpperCase();
    const id = randomUUID();
    await getPool().query(`INSERT INTO licences (id, org_id, licence_ref, operator_name, licence_type, status, issued_at, expires_at, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6,$7,$8)`,
      [id, REGISTRY_ORG, ref, name, type, b?.issued_at || null, b?.expires_at || null, userOf(h)]);
    await getPool().query(`INSERT INTO licence_status_log (status_log_id, org_id, licence_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, licence_ref: ref, operator_name: name, licence_type: type, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('licences/:id/transition') async transition(@Param('id') id: string, @Body() b: { status?: string; reason?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden'); if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (b?.status || '').trim().toUpperCase(); if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(`SELECT status FROM licences WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (rows.length === 0) throw fail(404, 'licence_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'licence_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(`UPDATE licences SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [newStatus, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO licence_status_log (status_log_id, org_id, licence_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, b?.reason || null, userOf(h)]);
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
