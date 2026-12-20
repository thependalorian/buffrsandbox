import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall, roleViolation } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

const SERVICE_NAME = 'health-provider-service';
const PORT = 3066;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real provider directory and not evidence of a registration.';
const FORMAT_NOTE = 'Provider, facility and practitioner identifiers and codes are synthetic and unconfirmed against any national health standard.';
const REGISTRY_ORG = PLATFORM_OPERATOR_ORG_ID;
const CALLER_ROLES = ['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER', 'CLINICIAN'];
const SIM_ROLES = new Set(CALLER_ROLES);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const sim = <T extends object>(body: T) => ({ ...body, simulation: true, simulation_note: SIMULATION_NOTE });
const fail = (status: number, error: string, extra: object = {}) => new HttpException(sim({ error, ...extra }), status);

function allow(headers: H): void {
  if (isServiceCall(headers)) return;
  const role = first(headers['x-member-role']);
  if (role && SIM_ROLES.has(role)) return;
  const violation = roleViolation(headers, CALLER_ROLES);
  if (violation) throw fail(403, violation.error, { detail: violation.detail });
}

async function injectFault(header?: string): Promise<void> {
  if (!header) return;
  const { rows } = await getPool().query(`SELECT code, metadata FROM type_definition WHERE domain = 'fault_scenario_code' AND code = $1 AND active = true`, [header.toUpperCase()]);
  const meta = rows[0]?.metadata as { http_status?: number; delay_ms?: number; message?: string } | undefined;
  if (!meta) throw fail(400, 'unknown_fault_scenario', { code: header });
  if (!meta.http_status) return void (await new Promise((r) => setTimeout(r, Math.min(Number(meta.delay_ms) || 0, 10_000))));
  throw fail(meta.http_status, rows[0].code, { message: meta.message, scope: 'per_request' });
}

type ProviderRow = { id: string; provider_ref: string; name: string; provider_type_code: string; status: string };
const PROVIDER_COLUMNS = `id, provider_ref, name, provider_type_code, status`;
async function providerByRef(ref: string): Promise<ProviderRow | undefined> {
  const { rows } = await getPool().query(`SELECT ${PROVIDER_COLUMNS} FROM health_providers WHERE org_id = $1 AND provider_ref = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, ref.trim().toUpperCase()]);
  return rows[0] as ProviderRow | undefined;
}

type FacilityRow = { id: string; facility_ref: string; name: string; facility_type_code: string; address: string; status: string };
const FACILITY_COLUMNS = `id, facility_ref, name, facility_type_code, address, status`;
async function facilityByRef(ref: string): Promise<FacilityRow | undefined> {
  const { rows } = await getPool().query(`SELECT ${FACILITY_COLUMNS} FROM health_facilities WHERE org_id = $1 AND facility_ref = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, ref.trim().toUpperCase()]);
  return rows[0] as FacilityRow | undefined;
}

type PractitionerRow = { id: string; practitioner_ref: string; name: string; profession_code: string; credential_status_code: string; status: string };
const PRACTITIONER_COLUMNS = `id, practitioner_ref, name, profession_code, credential_status_code, status`;
async function practitionerByRef(ref: string): Promise<PractitionerRow | undefined> {
  const { rows } = await getPool().query(`SELECT ${PRACTITIONER_COLUMNS} FROM health_practitioners WHERE org_id = $1 AND practitioner_ref = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, ref.trim().toUpperCase()]);
  return rows[0] as PractitionerRow | undefined;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_provider_directory', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('providers')
  async listProviders(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('name') name?: string, @Query('type') type?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT ${PROVIDER_COLUMNS} FROM health_providers WHERE org_id = $1 AND deleted_at IS NULL AND ($2::text IS NULL OR strpos(lower(name), lower($2)) > 0) AND ($3::text IS NULL OR provider_type_code = $3) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, name || null, type || null],
    );
    return sim({ providers: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('providers/:ref')
  async getProvider(@Param('ref') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await providerByRef(ref);
    if (!p) throw fail(404, 'provider_not_found');
    return sim({ provider: p, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('providers')
  async createProvider(@Body() body: { provider_ref?: string; name?: string; provider_type_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = (body?.provider_ref || '').trim().toUpperCase();
    const name = (body?.name || '').trim();
    const type = (body?.provider_type_code || '').trim().toUpperCase();
    if (!ref) throw fail(400, 'provider_ref_required');
    if (!name) throw fail(400, 'name_required');
    if (!type) throw fail(400, 'provider_type_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_providers (id, org_id, provider_ref, name, provider_type_code, status) VALUES ($1, $2, $3, $4, $5, 'ACTIVE')`,
      [id, REGISTRY_ORG, ref, name, type],
    );
    await getPool().query(
      `INSERT INTO health_provider_status_log (status_log_id, org_id, health_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'registered', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, provider_ref: ref, name, provider_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('providers/:ref/verify')
  async verifyProvider(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await providerByRef(ref);
    if (!p) throw fail(404, 'provider_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_providers SET status = 'ACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_provider_status_log (status_log_id, org_id, health_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ACTIVE', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, body?.reason || 'verified', (user && UUID.test(user)) ? user : null],
    );
    return sim({ provider_ref: p.provider_ref, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('providers/:ref/suspend')
  async suspendProvider(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await providerByRef(ref);
    if (!p) throw fail(404, 'provider_not_found');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_providers SET status = 'INACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_provider_status_log (status_log_id, org_id, health_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'INACTIVE', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ provider_ref: p.provider_ref, status: 'INACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('providers/:ref/reactivate')
  async reactivateProvider(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await providerByRef(ref);
    if (!p) throw fail(404, 'provider_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_providers SET status = 'ACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_provider_status_log (status_log_id, org_id, health_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ACTIVE', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, body?.reason || 'reactivated', (user && UUID.test(user)) ? user : null],
    );
    return sim({ provider_ref: p.provider_ref, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('providers/:ref/offboard')
  async offboardProvider(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await providerByRef(ref);
    if (!p) throw fail(404, 'provider_not_found');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_providers SET status = 'INACTIVE', deleted_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_provider_status_log (status_log_id, org_id, health_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'OFFBOARDED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ provider_ref: p.provider_ref, status: 'OFFBOARDED', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('facilities')
  async listFacilities(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('name') name?: string, @Query('type') type?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT ${FACILITY_COLUMNS} FROM health_facilities WHERE org_id = $1 AND deleted_at IS NULL AND ($2::text IS NULL OR strpos(lower(name), lower($2)) > 0) AND ($3::text IS NULL OR facility_type_code = $3) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, name || null, type || null],
    );
    return sim({ facilities: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('facilities/:ref')
  async getFacility(@Param('ref') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const f = await facilityByRef(ref);
    if (!f) throw fail(404, 'facility_not_found');
    return sim({ facility: f, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('practitioners')
  async listPractitioners(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('name') name?: string, @Query('profession') profession?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT ${PRACTITIONER_COLUMNS} FROM health_practitioners WHERE org_id = $1 AND deleted_at IS NULL AND ($2::text IS NULL OR strpos(lower(name), lower($2)) > 0) AND ($3::text IS NULL OR profession_code = $3) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, name || null, profession || null],
    );
    return sim({ practitioners: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('practitioners/:ref')
  async getPractitioner(@Param('ref') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await practitionerByRef(ref);
    if (!p) throw fail(404, 'practitioner_not_found');
    return sim({ practitioner: p, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('practitioners')
  async createPractitioner(@Body() body: { practitioner_ref?: string; name?: string; profession_code?: string; credential_status_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = (body?.practitioner_ref || '').trim().toUpperCase();
    const name = (body?.name || '').trim();
    const profession = (body?.profession_code || '').trim().toUpperCase();
    const cred = (body?.credential_status_code || 'PENDING').trim().toUpperCase();
    if (!ref) throw fail(400, 'practitioner_ref_required');
    if (!name) throw fail(400, 'name_required');
    if (!profession) throw fail(400, 'profession_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_practitioners (id, org_id, practitioner_ref, name, profession_code, credential_status_code, status) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE')`,
      [id, REGISTRY_ORG, ref, name, profession, cred],
    );
    await getPool().query(
      `INSERT INTO health_practitioner_status_log (status_log_id, org_id, health_practitioner_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'registered', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, practitioner_ref: ref, name, profession_code: profession, credential_status_code: cred, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('practitioners/:ref/verify')
  async verifyPractitioner(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await practitionerByRef(ref);
    if (!p) throw fail(404, 'practitioner_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_practitioners SET credential_status_code = 'VERIFIED', status = 'ACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_practitioner_status_log (status_log_id, org_id, health_practitioner_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ACTIVE', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, body?.reason || 'verified', (user && UUID.test(user)) ? user : null],
    );
    return sim({ practitioner_ref: p.practitioner_ref, credential_status_code: 'VERIFIED', status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('practitioners/:ref/suspend')
  async suspendPractitioner(@Param('ref') ref: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await practitionerByRef(ref);
    if (!p) throw fail(404, 'practitioner_not_found');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_practitioners SET credential_status_code = 'SUSPENDED', status = 'INACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`, [p.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_practitioner_status_log (status_log_id, org_id, health_practitioner_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'INACTIVE', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, p.id, p.status, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ practitioner_ref: p.practitioner_ref, credential_status_code: 'SUSPENDED', status: 'INACTIVE', sandbox_format_note: FORMAT_NOTE });
  }
  @Post('affiliations')
  async createAffiliation(@Body() body: { provider_ref?: string; practitioner_ref?: string; facility_ref?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const provider = await providerByRef(body?.provider_ref || '');
    const practitioner = await practitionerByRef(body?.practitioner_ref || '');
    if (!provider) throw fail(404, 'provider_not_found');
    if (!practitioner) throw fail(404, 'practitioner_not_found');
    const facility = body?.facility_ref ? await facilityByRef(body.facility_ref) : undefined;
    if (body?.facility_ref && !facility) throw fail(404, 'facility_not_found');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_provider_affiliations (id, org_id, provider_id, practitioner_id, facility_id, status_code, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6)`, [id, REGISTRY_ORG, provider.id, practitioner.id, facility ? facility.id : null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_provider_affiliation_status_log (status_log_id, org_id, health_provider_affiliation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','affiliated',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, provider_ref: provider.provider_ref, practitioner_ref: practitioner.practitioner_ref, facility_ref: facility ? facility.facility_ref : null, status_code: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('affiliations/:id/end')
  async endAffiliation(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_affiliation_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_provider_affiliations WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'affiliation_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_provider_affiliations SET status_code='ENDED', ended_at=now(), updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_provider_affiliation_status_log (status_log_id, org_id, health_provider_affiliation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'ENDED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'ended', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'ENDED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('practitioners/:ref/credentials')
  async addCredential(@Param('ref') ref: string, @Body() body: { credential_code?: string; expires_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await practitionerByRef(ref); if (!p) throw fail(404, 'practitioner_not_found');
    const code = (body?.credential_code || '').trim(); if (!code) throw fail(400, 'credential_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_practitioner_credentials (id, org_id, practitioner_id, credential_code, expires_at, status_code, created_by_user_id) VALUES ($1,$2,$3,$4,$5::timestamptz,'VALID',$6)`, [id, REGISTRY_ORG, p.id, code, body?.expires_at || null, (user && UUID.test(user)) ? user : null]);
    return sim({ id, practitioner_ref: p.practitioner_ref, credential_code: code, status_code: 'VALID', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('credentials/:id/renew')
  async renewCredential(@Param('id') id: string, @Body() body: { expires_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_credential_id');
    const { rows } = await getPool().query(`SELECT id FROM health_practitioner_credentials WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'credential_not_found');
    await getPool().query(`UPDATE health_practitioner_credentials SET status_code='RENEWED', expires_at=$1::timestamptz, updated_at=now() WHERE id=$2 AND org_id=$3`, [body?.expires_at || null, id, REGISTRY_ORG]);
    return sim({ id, status_code: 'RENEWED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('credentials/:id/expire')
  async expireCredential(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_credential_id');
    const { rows } = await getPool().query(`SELECT id FROM health_practitioner_credentials WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'credential_not_found');
    await getPool().query(`UPDATE health_practitioner_credentials SET status_code='EXPIRED', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    return sim({ id, status_code: 'EXPIRED', sandbox_format_note: FORMAT_NOTE });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });