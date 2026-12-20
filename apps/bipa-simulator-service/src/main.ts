import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall, roleViolation } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import { checkOutcome, type Standing } from './rules';

/**
 * Simulation of a company registry, so a bank, payment firm or other innovator rehearses know-your-business (KYB) checks against INVENTED companies.
 * No live BIPA connection and no real company data (framework boundaries B3 and B4). The registration-number format and the field list are a sandbox
 * draft, unconfirmed against BIPA guidance. The register belongs to the platform operator organisation and is readable by every authenticated caller;
 * each check is logged under the caller's own organisation. Owns: bipa_entities, bipa_entity_status_log, bipa_entity_members, bipa_lookup_log (0220).
 * Faults: header x-fault-scenario with a code from the type_definition domain fault_scenario_code, the same catalogue the bank simulator uses.
 */
const SERVICE_NAME = 'bipa-simulator-service';
const PORT = 3060;
const SIMULATION_NOTE = 'Sandbox simulation. Not the BIPA register and not evidence of a registration.';
const FORMAT_NOTE = 'Registration-number format and field list are a sandbox draft, unconfirmed against BIPA guidance.';
const REGISTRY_ORG = PLATFORM_OPERATOR_ORG_ID;
const CALLER_ROLES = ['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const sim = <T extends object>(body: T) => ({ ...body, simulation: true, simulation_note: SIMULATION_NOTE });
const fail = (status: number, error: string, extra: object = {}) => new HttpException(sim({ error, ...extra }), status);

/** Reads and checks are for signed-in callers whose role is on the list, or for a platform service. */
function allow(headers: H): void {
  if (isServiceCall(headers)) return;
  const violation = roleViolation(headers, CALLER_ROLES);
  if (violation) throw fail(403, violation.error, { detail: violation.detail });
}

/** A fault scenario named on the request answers for it (a slow one only delays); unknown codes are refused. */
async function injectFault(header?: string): Promise<void> {
  if (!header) return;
  const { rows } = await getPool().query(`SELECT code, metadata FROM type_definition WHERE domain = 'fault_scenario_code' AND code = $1 AND active = true`, [header.toUpperCase()]);
  const meta = rows[0]?.metadata as { http_status?: number; delay_ms?: number; message?: string } | undefined;
  if (!meta) throw fail(400, 'unknown_fault_scenario', { code: header });
  if (!meta.http_status) return void (await new Promise((r) => setTimeout(r, Math.min(Number(meta.delay_ms) || 0, 10_000))));
  throw fail(meta.http_status, rows[0].code, { message: meta.message, scope: 'per_request' });
}

async function codeSet(domain: string, key: 'good_standing'): Promise<Set<string>> {
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = $1 AND active = true AND metadata->>$2 = 'true'`, [domain, key]);
  return new Set(rows.map((r) => r.code as string));
}

type EntityRow = { id: string; registration_number: string; name: string; entity_type_code: string; status: string; registered_on: string; registered_address: string; annual_return_status_code: string };
const ENTITY_COLUMNS = `id, registration_number, name, entity_type_code, status, to_char(registered_on, 'YYYY-MM-DD') AS registered_on, registered_address, annual_return_status_code`;

async function standingOf(e: EntityRow): Promise<Standing> {
  const [status, annual] = await Promise.all([codeSet('bipa_entity_status', 'good_standing'), codeSet('bipa_annual_return_status', 'good_standing')]);
  return { statusGood: status.has(e.status), returnGood: annual.has(e.annual_return_status_code) };
}

const view = async (e: EntityRow) => {
  const { id: _id, ...rest } = e;
  const s = await standingOf(e);
  return { ...rest, in_good_standing: s.statusGood && s.returnGood, sandbox_format_note: FORMAT_NOTE };
};

async function entityByNumber(registrationNumber: string): Promise<EntityRow | undefined> {
  const { rows } = await getPool().query(`SELECT ${ENTITY_COLUMNS} FROM bipa_entities WHERE org_id = $1 AND registration_number = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, registrationNumber.trim().toUpperCase()]);
  return rows[0] as EntityRow | undefined;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'company_registry_simulation', sandbox_format_note: FORMAT_NOTE });
  }

  /** Search by name fragment, exact registration number, status or entity type. The list is paginated by the tenant middleware. */
  @Get('entities')
  async list(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('name') name?: string, @Query('registration_number') number?: string, @Query('status') status?: string, @Query('type') type?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT ${ENTITY_COLUMNS} FROM bipa_entities
       WHERE org_id = $1 AND deleted_at IS NULL
         AND ($2::text IS NULL OR strpos(lower(name), lower($2)) > 0)
         AND ($3::text IS NULL OR registration_number = upper($3))
         AND ($4::text IS NULL OR status = $4) AND ($5::text IS NULL OR entity_type_code = $5)
       ORDER BY name, registration_number LIMIT 1000`,
      [REGISTRY_ORG, name || null, number || null, status || null, type || null],
    );
    return sim({ entities: await Promise.all(rows.map((r) => view(r as EntityRow))) });
  }

  @Get('entities/:registrationNumber')
  async get(@Param('registrationNumber') number: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const e = await entityByNumber(number);
    if (!e) throw fail(404, 'entity_not_found');
    return sim({ entity: await view(e) });
  }

  @Get('entities/:registrationNumber/members')
  async members(@Param('registrationNumber') number: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const e = await entityByNumber(number);
    if (!e) throw fail(404, 'entity_not_found');
    const { rows } = await getPool().query(
      `SELECT person_name, role_code, share_percent::text AS share_percent, is_pep_flag, to_char(appointed_on, 'YYYY-MM-DD') AS appointed_on
       FROM bipa_entity_members WHERE org_id = $1 AND bipa_entity_id = $2 AND deleted_at IS NULL ORDER BY role_code, person_name`,
      [REGISTRY_ORG, e.id],
    );
    return sim({ registration_number: e.registration_number, members: rows });
  }

  /** A KYB check: does this registration number exist, does the claimed name agree, and is the entity in good standing. Logged under the caller's organisation. */
  @Post('checks')
  async check(@Body() body: { registration_number?: string; claimed_name?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const number = body?.registration_number?.trim();
    const claimed = body?.claimed_name?.trim();
    if (!number || !claimed) throw fail(400, 'registration_number_and_claimed_name_required');
    const e = await entityByNumber(number);
    const ignored = ((await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'bipa_policy' AND code = 'NAME_MATCH_IGNORED_WORDS' AND active = true`)).rows[0]?.v ?? []) as string[];
    const outcome = checkOutcome({ found: Boolean(e), registeredName: e?.name, claimedName: claimed, standing: e ? await standingOf(e) : undefined, ignored });
    const id = randomUUID();
    const org = first(headers['x-org-id']) || PLATFORM_OPERATOR_ORG_ID;
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO bipa_lookup_log (id, org_id, bipa_entity_id, requested_registration_number, claimed_name, result_code, reasons, requested_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
      [id, org, e?.id ?? null, number.slice(0, 64), claimed.slice(0, 255), outcome.result, JSON.stringify(outcome.reasons), user && UUID.test(user) ? user : null],
    );
    return sim({ id, result: outcome.result, reasons: outcome.reasons, entity: e ? await view(e) : null });
  }

  @Get('checks/:id')
  async checkById(@Param('id') id: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const org = first(headers['x-org-id']) || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = UUID.test(id)
      ? await getPool().query(
        `SELECT id, requested_registration_number, claimed_name, result_code AS result, reasons, created_at FROM bipa_lookup_log WHERE id = $1 AND org_id = $2`, [id, org])
      : { rows: [] };
    if (!rows[0]) throw fail(404, 'check_not_found');
    return sim({ check: rows[0] });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
