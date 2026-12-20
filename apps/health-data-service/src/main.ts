import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall, roleViolation, serviceFetch, serviceAuthHeaders } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

/** Synthetic health data so an innovator rehearses health information access against INVENTED patients and INVENTED records. No live health system, no real patient data, no MoHSS connection. */
const SERVICE_NAME = 'health-data-service';
const PORT = 3062;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real health record and not evidence of a clinical fact.';
const FORMAT_NOTE = 'Patient identifiers, codes and records are synthetic and unconfirmed against any national health information standard.';
const REGISTRY_ORG = PLATFORM_OPERATOR_ORG_ID;
const UPSTREAM_CONSENTS = process.env.UPSTREAM_CONSENTS || 'http://127.0.0.1:3048';
const CALLER_ROLES = ['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER', 'CLINICIAN'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIM_ROLES = new Set(['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER', 'CLINICIAN']);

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

type PatientRow = { id: string; patient_ref: string; given_name: string; family_name: string; birth_date: string; sex_code: string };

const PATIENT_COLUMNS = `id, patient_ref, given_name, family_name, to_char(birth_date, 'YYYY-MM-DD') AS birth_date, sex_code`;

async function patientByRef(ref: string): Promise<PatientRow | undefined> {
  const { rows } = await getPool().query(`SELECT ${PATIENT_COLUMNS} FROM health_patients WHERE org_id = $1 AND patient_ref = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, ref.trim().toUpperCase()]);
  return rows[0] as PatientRow | undefined;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_health_data', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients')
  async listPatients(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('name') name?: string, @Query('ref') ref?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT ${PATIENT_COLUMNS} FROM health_patients
       WHERE org_id = $1 AND deleted_at IS NULL
         AND ($2::text IS NULL OR strpos(lower(given_name || ' ' || family_name), lower($2)) > 0)
         AND ($3::text IS NULL OR patient_ref = upper($3))
       ORDER BY family_name, given_name, patient_ref LIMIT 500`,
      [REGISTRY_ORG, name || null, ref || null],
    );
    return sim({ patients: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef')
  async getPatient(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    return sim({ patient: p, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/summary')
  async summary(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const counts = await Promise.all([
      getPool().query(`SELECT count(*)::int AS n FROM health_encounters WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, p.id]),
      getPool().query(`SELECT count(*)::int AS n FROM health_observations WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, p.id]),
      getPool().query(`SELECT count(*)::int AS n FROM health_conditions WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, p.id]),
      getPool().query(`SELECT count(*)::int AS n FROM health_medications WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, p.id]),
      getPool().query(`SELECT count(*)::int AS n FROM health_allergies WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`, [REGISTRY_ORG, p.id]),
    ]);
    return sim({ patient: p, counts: { encounters: counts[0].rows[0].n, observations: counts[1].rows[0].n, conditions: counts[2].rows[0].n, medications: counts[3].rows[0].n, allergies: counts[4].rows[0].n }, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/observations')
  async observations(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('category') category?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, category_code, code, value_text, unit, to_char(observed_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS observed_at
       FROM health_observations WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL
         AND ($3::text IS NULL OR category_code = $3)
       ORDER BY observed_at DESC LIMIT 500`,
      [REGISTRY_ORG, p.id, category || null],
    );
    return sim({ patient_ref: p.patient_ref, observations: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/conditions')
  async conditions(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, code, status_code, to_char(onset_date, 'YYYY-MM-DD') AS onset_date FROM health_conditions WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL ORDER BY onset_date DESC`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, conditions: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/medications')
  async medications(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, code, status_code, to_char(prescribed_on, 'YYYY-MM-DD') AS prescribed_on FROM health_medications WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL ORDER BY prescribed_on DESC`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, medications: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/allergies')
  async allergies(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, substance_code, reaction, severity_code FROM health_allergies WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, allergies: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/encounters')
  async encounters(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, facility_code, practitioner_code, encounter_type_code, to_char(started_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS started_at, to_char(ended_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS ended_at FROM health_encounters WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL ORDER BY started_at DESC`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, encounters: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/encounters')
  async createEncounter(@Param('patientRef') ref: string, @Body() body: { facility_code?: string; practitioner_code?: string; encounter_type_code?: string; started_at?: string; ended_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const facility = (body?.facility_code || '').trim();
    const practitioner = (body?.practitioner_code || '').trim();
    const type = (body?.encounter_type_code || 'OUTPATIENT').trim().toUpperCase();
    if (!facility) throw fail(400, 'facility_code_required');
    if (!practitioner) throw fail(400, 'practitioner_code_required');
    const started = body?.started_at ? new Date(body.started_at) : new Date();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_encounters (id, org_id, patient_id, facility_code, practitioner_code, encounter_type_code, started_at, ended_at, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz, $8::timestamptz, $9)`,
      [id, REGISTRY_ORG, p.id, facility, practitioner, type, started.toISOString(), body?.ended_at || null, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, facility_code: facility, practitioner_code: practitioner, encounter_type_code: type, started_at: started.toISOString(), sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/conditions')
  async createCondition(@Param('patientRef') ref: string, @Body() body: { code?: string; status_code?: string; onset_date?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const code = (body?.code || '').trim();
    if (!code) throw fail(400, 'code_required');
    const status = (body?.status_code || 'ACTIVE').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_conditions (id, org_id, patient_id, code, status_code, onset_date, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6::date, $7)`,
      [id, REGISTRY_ORG, p.id, code, status, body?.onset_date || null, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, code, status_code: status, onset_date: body?.onset_date || null, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/observations')
  async createObservation(@Param('patientRef') ref: string, @Body() body: { category_code?: string; code?: string; value_text?: string; unit?: string; observed_at?: string; encounter_id?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const category = (body?.category_code || 'VITAL').trim().toUpperCase();
    const code = (body?.code || '').trim();
    const value = (body?.value_text || '').trim();
    if (!code) throw fail(400, 'code_required');
    if (!value) throw fail(400, 'value_text_required');
    const observed = body?.observed_at ? new Date(body.observed_at) : new Date();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_observations (id, org_id, patient_id, encounter_id, category_code, code, value_text, unit, observed_at, created_by_user_id) VALUES ($1, $2, $3, $4::uuid, $5, $6, $7, $8, $9::timestamptz, $10)`,
      [id, REGISTRY_ORG, p.id, body?.encounter_id || null, category, code, value, body?.unit || null, observed.toISOString(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, category_code: category, code, value_text: value, unit: body?.unit || null, observed_at: observed.toISOString(), sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/medications')
  async createMedication(@Param('patientRef') ref: string, @Body() body: { code?: string; status_code?: string; prescribed_on?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const code = (body?.code || '').trim();
    if (!code) throw fail(400, 'code_required');
    const status = (body?.status_code || 'ACTIVE').trim().toUpperCase();
    const prescribed = body?.prescribed_on ? body.prescribed_on : new Date().toISOString().slice(0, 10);
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_medications (id, org_id, patient_id, code, status_code, prescribed_on, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6::date, $7)`,
      [id, REGISTRY_ORG, p.id, code, status, prescribed, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, code, status_code: status, prescribed_on: prescribed, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/medication-dispenses')
  async createMedicationDispense(@Param('patientRef') ref: string, @Body() body: { medication_id?: string; prescriber_code?: string; pharmacy_code?: string; quantity?: number }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const prescriber = (body?.prescriber_code || '').trim();
    if (!prescriber) throw fail(400, 'prescriber_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_medication_dispenses (id, org_id, patient_id, medication_id, prescriber_code, pharmacy_code, quantity, status_code) VALUES ($1, $2, $3, $4::uuid, $5, $6, $7, 'PRESCRIBED')`,
      [id, REGISTRY_ORG, p.id, body?.medication_id || null, prescriber, body?.pharmacy_code || null, body?.quantity || 1],
    );
    await getPool().query(
      `INSERT INTO health_medication_dispense_status_log (status_log_id, org_id, health_medication_dispense_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'PRESCRIBED', 'prescribed', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, status_code: 'PRESCRIBED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medication-dispenses/:id/dispense')
  async dispenseMedication(@Param('id') id: string, @Body() body: { pharmacy_code?: string; quantity?: number; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_dispense_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_medication_dispenses WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'dispense_not_found');
    const user = first(headers['x-user-id']);
    const status = body?.quantity !== undefined ? 'PARTIAL' : 'DISPENSED';
    await getPool().query(`UPDATE health_medication_dispenses SET status_code = $1, pharmacy_code = COALESCE($2, pharmacy_code), dispensed_at = now(), updated_at = now() WHERE id = $3 AND org_id = $4`, [status, body?.pharmacy_code || null, id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_medication_dispense_status_log (status_log_id, org_id, health_medication_dispense_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, status, body?.reason || 'dispensed', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: status, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medication-dispenses/:id/cancel')
  async cancelMedicationDispense(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_dispense_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_medication_dispenses WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'dispense_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_medication_dispenses SET status_code = 'CANCELLED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_medication_dispense_status_log (status_log_id, org_id, health_medication_dispense_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'CANCELLED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'CANCELLED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medication-dispenses/:id/reconcile')
  async reconcileMedicationDispense(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_dispense_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_medication_dispenses WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'dispense_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_medication_dispenses SET status_code = 'RECONCILED', reconciled_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_medication_dispense_status_log (status_log_id, org_id, health_medication_dispense_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'RECONCILED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'reconciled', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'RECONCILED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/allergies')
  async createAllergy(@Param('patientRef') ref: string, @Body() body: { substance_code?: string; reaction?: string; severity_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const substance = (body?.substance_code || '').trim();
    const reaction = (body?.reaction || '').trim();
    if (!substance) throw fail(400, 'substance_code_required');
    if (!reaction) throw fail(400, 'reaction_required');
    const severity = (body?.severity_code || 'MILD').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_allergies (id, org_id, patient_id, substance_code, reaction, severity_code, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, REGISTRY_ORG, p.id, substance, reaction, severity, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, substance_code: substance, reaction, severity_code: severity, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/allergy-safety-check')
  async allergySafetyCheck(@Param('patientRef') ref: string, @Body() body: { medication_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const medCode = (body?.medication_code || '').trim();
    if (!medCode) throw fail(400, 'medication_code_required');
    const { rows } = await getPool().query(
      `SELECT substance_code, reaction, severity_code FROM health_allergies WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL`,
      [REGISTRY_ORG, p.id],
    );
    const conflicts = rows.filter((r: any) => r.substance_code.toUpperCase() === medCode.toUpperCase() || r.substance_code.toUpperCase().includes(medCode.toUpperCase()));
    const safe = conflicts.length === 0;
    return sim({ patient_ref: p.patient_ref, medication_code: medCode, safe, conflicts, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Diagnostics chain (G-092) ---

  @Post('patients/:patientRef/diagnostic-orders')
  async createDiagnosticOrder(@Param('patientRef') ref: string, @Body() body: { practitioner_code?: string; test_code?: string; encounter_id?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const practitioner = (body?.practitioner_code || '').trim();
    const testCode = (body?.test_code || '').trim();
    if (!practitioner) throw fail(400, 'practitioner_code_required');
    if (!testCode) throw fail(400, 'test_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_diagnostic_orders (id, org_id, patient_id, encounter_id, practitioner_code, test_code, status_code, reason, created_by_user_id) VALUES ($1, $2, $3, $4::uuid, $5, $6, 'ORDERED', $7, $8)`,
      [id, REGISTRY_ORG, p.id, body?.encounter_id || null, practitioner, testCode, body?.reason || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_diagnostic_order_status_log (status_log_id, org_id, health_diagnostic_order_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ORDERED', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, id, body?.reason || 'ordered', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, test_code: testCode, status_code: 'ORDERED', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/diagnostic-orders')
  async listDiagnosticOrders(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT id, practitioner_code, test_code, status_code, to_char(ordered_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS ordered_at, reason FROM health_diagnostic_orders WHERE org_id = $1 AND patient_id = $2 AND deleted_at IS NULL ORDER BY ordered_at DESC`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, orders: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-orders/:id/accept')
  async acceptDiagnosticOrder(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_order_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_diagnostic_orders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'order_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_diagnostic_orders SET status_code = 'ACCEPTED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_diagnostic_order_status_log (status_log_id, org_id, health_diagnostic_order_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ACCEPTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'accepted', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'ACCEPTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-orders/:id/reject')
  async rejectDiagnosticOrder(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_order_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_diagnostic_orders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'order_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_diagnostic_orders SET status_code = 'REJECTED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_diagnostic_order_status_log (status_log_id, org_id, health_diagnostic_order_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'REJECTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'REJECTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-orders/:id/specimens')
  async registerSpecimen(@Param('id') id: string, @Body() body: { specimen_ref?: string; collected_by?: string; collected_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_order_id');
    const { rows: orows } = await getPool().query(`SELECT id FROM health_diagnostic_orders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!orows[0]) throw fail(404, 'order_not_found');
    const ref = (body?.specimen_ref || '').trim();
    if (!ref) throw fail(400, 'specimen_ref_required');
    const sid = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_specimens (id, org_id, order_id, specimen_ref, status_code, collected_at, collected_by) VALUES ($1, $2, $3, $4, 'REGISTERED', $5::timestamptz, $6)`,
      [sid, REGISTRY_ORG, id, ref, body?.collected_at || new Date().toISOString(), body?.collected_by || null],
    );
    await getPool().query(
      `INSERT INTO health_specimen_status_log (status_log_id, org_id, health_specimen_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'REGISTERED', 'specimen registered', $4)`,
      [randomUUID(), REGISTRY_ORG, sid, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id: sid, order_id: id, specimen_ref: ref, status_code: 'REGISTERED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('specimens/:id/collect')
  async collectSpecimen(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_specimen_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_specimens WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'specimen_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_specimens SET status_code = 'COLLECTED', collected_at = COALESCE(collected_at, now()), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_specimen_status_log (status_log_id, org_id, health_specimen_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'COLLECTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'collected', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'COLLECTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('specimens/:id/receive')
  async receiveSpecimen(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_specimen_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_specimens WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'specimen_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_specimens SET status_code = 'RECEIVED', received_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_specimen_status_log (status_log_id, org_id, health_specimen_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'RECEIVED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'received', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'RECEIVED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-results')
  async recordDiagnosticResult(@Body() body: { order_id?: string; specimen_id?: string; result_code?: string; value_text?: string; unit?: string; status_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const orderId = (body?.order_id || '').trim();
    if (!orderId || !UUID.test(orderId)) throw fail(400, 'order_id_required');
    const { rows: orows } = await getPool().query(`SELECT id FROM health_diagnostic_orders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [orderId, REGISTRY_ORG]);
    if (!orows[0]) throw fail(404, 'order_not_found');
    const code = (body?.result_code || '').trim();
    const value = (body?.value_text || '').trim();
    if (!code) throw fail(400, 'result_code_required');
    if (!value) throw fail(400, 'value_text_required');
    const status = (body?.status_code || 'FINAL').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_diagnostic_results (id, org_id, order_id, specimen_id, result_code, value_text, unit, status_code, created_by_user_id) VALUES ($1, $2, $3, $4::uuid, $5, $6, $7, $8, $9)`,
      [id, REGISTRY_ORG, orderId, body?.specimen_id || null, code, value, body?.unit || null, status, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_diagnostic_result_status_log (status_log_id, org_id, health_diagnostic_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, $4, 'result recorded', $5)`,
      [randomUUID(), REGISTRY_ORG, id, status, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, order_id: orderId, result_code: code, value_text: value, unit: body?.unit || null, status_code: status, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-results/:id/amend')
  async amendDiagnosticResult(@Param('id') id: string, @Body() body: { value_text?: string; unit?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_result_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code, order_id, result_code, value_text, unit FROM health_diagnostic_results WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'result_not_found');
    const user = first(headers['x-user-id']);
    const newVal = (body?.value_text || rows[0].value_text).trim();
    const newUnit = body?.unit !== undefined ? body.unit : rows[0].unit;
    const newId = randomUUID();
    await getPool().query(
      `INSERT INTO health_diagnostic_results (id, org_id, order_id, result_code, value_text, unit, status_code, amended_from_id, amendment_reason) VALUES ($1, $2, $3, $4, $5, $6, 'AMENDED', $7, $8)`,
      [newId, REGISTRY_ORG, rows[0].order_id, rows[0].result_code, newVal, newUnit, id, reason],
    );
    await getPool().query(`UPDATE health_diagnostic_results SET status_code = 'AMENDED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_diagnostic_result_status_log (status_log_id, org_id, health_diagnostic_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'AMENDED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, newId, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id: newId, amended_from: id, status_code: 'AMENDED', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('diagnostic-results')
  async listDiagnosticResults(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, order_id, result_code, value_text, unit, status_code, created_at FROM health_diagnostic_results WHERE org_id=$1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`, [REGISTRY_ORG]);
    return sim({ results: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('critical-results')
  async listCriticalResults(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, result_id, patient_id, status_code, triggered_at, acknowledged_at FROM health_critical_results WHERE org_id=$1 AND deleted_at IS NULL ORDER BY triggered_at DESC LIMIT 100`, [REGISTRY_ORG]);
    return sim({ critical_results: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('diagnostic-reports')
  async issueDiagnosticReport(@Body() body: { order_id?: string; result_id?: string; report_text?: string; issued_by?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const orderId = (body?.order_id || '').trim();
    if (!orderId || !UUID.test(orderId)) throw fail(400, 'order_id_required');
    const { rows: orows } = await getPool().query(`SELECT id FROM health_diagnostic_orders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [orderId, REGISTRY_ORG]);
    if (!orows[0]) throw fail(404, 'order_not_found');
    const text = (body?.report_text || '').trim();
    if (!text) throw fail(400, 'report_text_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_diagnostic_reports (id, org_id, order_id, result_id, report_text, status_code, issued_by) VALUES ($1, $2, $3, $4::uuid, $5, 'ISSUED', $6)`,
      [id, REGISTRY_ORG, orderId, body?.result_id || null, text, body?.issued_by || null],
    );
    await getPool().query(
      `INSERT INTO health_diagnostic_report_status_log (status_log_id, org_id, health_diagnostic_report_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ISSUED', 'report issued', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, order_id: orderId, status_code: 'ISSUED', sandbox_format_note: FORMAT_NOTE });
  }

  /** Log an access attempt against a patient record. Returns granted or denied. Synthetic only. */
  @Post('access-check')
  async accessCheck(@Body() body: { patient_ref?: string; purpose_code?: string; data_categories?: string[] }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = body?.patient_ref?.trim();
    const purpose = body?.purpose_code?.trim() || 'CONTINUITY_OF_CARE';
    const categories = Array.isArray(body?.data_categories) ? body.data_categories : [];
    if (!ref) throw fail(400, 'patient_ref_required');
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const role = first(headers['x-member-role']) || (isServiceCall(headers) ? 'PLATFORM_ADMIN' : '');
    const emergency = purpose === 'EMERGENCY';
    const org = first(headers['x-org-id']) || REGISTRY_ORG;
    const user = first(headers['x-user-id']);
    const hasConsent = await (async () => {
      if (emergency) return true;
      if (role === 'CLINICIAN' || role === 'PLATFORM_ADMIN' || role === 'CUSTODIAN_OFFICER') return true;
      // Canonical decision via consent-service (DEC-30 adapter).
      try {
        const params = new URLSearchParams({ patient_ref: p.patient_ref, grantee_org_id: org, scope_code: categories.length ? categories[0] : 'HEALTH_ALL' });
        const r = await serviceFetch(`${UPSTREAM_CONSENTS}/consents/health/decision?${params.toString()}`, {
          headers: { ...serviceAuthHeaders(), 'x-org-id': REGISTRY_ORG },
        });
        const data = (await r.json()) as { granted?: boolean };
        if (r.ok && typeof data.granted === 'boolean') return data.granted;
      } catch {
        // fall through to local cache
      }
      const { rows } = await getPool().query(
        `SELECT 1 FROM health_consent_records
         WHERE org_id = $1 AND patient_id = $2 AND grantee_org_id = $3 AND status = 'ACTIVE'
           AND (expires_at IS NULL OR expires_at > now()) AND deleted_at IS NULL
           AND ($4::text[] IS NULL OR scope_code = ANY($4::text[]) OR scope_code = 'ALL')
         LIMIT 1`,
        [REGISTRY_ORG, p.id, org, categories.length ? categories : null],
      );
      return rows.length > 0;
    })();
    const granted = hasConsent;
    const outcome = granted ? 'GRANTED' : 'DENIED';
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO health_access_log (id, org_id, patient_id, requester_org_id, requester_user_id, purpose_code, data_categories, outcome_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
      [id, REGISTRY_ORG, p.id, org, (user && UUID.test(user)) ? user : null, purpose, JSON.stringify(categories), outcome],
    );
    return sim({ id, patient_ref: p.patient_ref, purpose_code: purpose, outcome_code: outcome, emergency, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('consents')
  async createConsent(@Body() body: { patient_ref?: string; grantee_org_id?: string; scope_code?: string; purpose_code?: string; expires_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = body?.patient_ref?.trim();
    const granteeOrg = body?.grantee_org_id?.trim();
    if (!ref) throw fail(400, 'patient_ref_required');
    if (!granteeOrg || !UUID.test(granteeOrg)) throw fail(400, 'grantee_org_id_required');
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const scope = (body?.scope_code || 'ALL').trim().toUpperCase();
    const purpose = (body?.purpose_code || 'CONTINUITY_OF_CARE').trim().toUpperCase();
    const healthScope = scope === 'ALL' ? 'HEALTH_ALL' : `HEALTH_${scope}`;
    const org = first(headers['x-org-id']) || REGISTRY_ORG;
    const user = first(headers['x-user-id']);
    // Delegate the canonical grant to consent-service (DEC-30 adapter).
    let canonicalId: string | null = null;
    try {
      const r = await serviceFetch(`${UPSTREAM_CONSENTS}/consents/health`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...serviceAuthHeaders(), 'x-org-id': org },
        body: JSON.stringify({ patient_ref: p.patient_ref, grantee_org_id: granteeOrg, scope_code: healthScope, purpose_code: purpose, expires_at: body?.expires_at || null }),
      });
      const data = (await r.json()) as { id?: string; error?: string };
      if (!r.ok || data.error || !data.id) throw new Error(data.error || 'consent_service_unavailable');
      canonicalId = data.id;
    } catch (e) {
      throw fail(503, 'consent_service_unavailable', { detail: e instanceof Error ? e.message : String(e) });
    }
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO health_consent_records (id, org_id, patient_id, grantee_org_id, grantee_user_id, scope_code, purpose_code, status, expires_at, consent_service_record_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8::timestamptz, $9)`,
      [id, REGISTRY_ORG, p.id, granteeOrg, (user && UUID.test(user)) ? user : null, scope, purpose, body?.expires_at || null, canonicalId],
    );
    await getPool().query(
      `INSERT INTO health_consent_records_status_log (status_log_id, org_id, health_consent_record_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'ACTIVE', 'consent granted (canonical ' || $4 || ')', $5)`,
      [randomUUID(), REGISTRY_ORG, id, canonicalId, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, scope_code: scope, purpose_code: purpose, status: 'ACTIVE', expires_at: body?.expires_at || null, canonical_consent_id: canonicalId, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('consents')
  async listConsents(@Query('patient_ref') ref: string | undefined, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const patientFilter = ref ? await patientByRef(ref) : undefined;
    const { rows } = await getPool().query(
      `SELECT id, patient_id, grantee_org_id, scope_code, purpose_code, status, granted_at, expires_at, revoked_at
       FROM health_consent_records WHERE org_id = $1 AND deleted_at IS NULL
         AND ($2::uuid IS NULL OR patient_id = $2)
       ORDER BY granted_at DESC LIMIT 500`,
      [REGISTRY_ORG, patientFilter ? patientFilter.id : null],
    );
    return sim({ consents: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('consents/:id/revoke')
  async revokeConsent(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_consent_id');
    const { rows } = await getPool().query(`SELECT id, status FROM health_consent_records WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'consent_not_found');
    if (rows[0].status !== 'ACTIVE') throw fail(409, 'consent_not_active');
    const user = first(headers['x-user-id']);
    // Revoke canonical first (fail closed).
    const { rows: crows } = await getPool().query(`SELECT consent_service_record_id FROM health_consent_records WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    const canonicalId = crows[0]?.consent_service_record_id;
    if (canonicalId) {
      try {
        const r = await serviceFetch(`${UPSTREAM_CONSENTS}/consents/health/${canonicalId}/revoke`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...serviceAuthHeaders(), 'x-org-id': REGISTRY_ORG },
          body: JSON.stringify({ reason: body?.reason || 'revoked by requester' }),
        });
        if (!r.ok) throw new Error('consent_revoke_failed');
      } catch (e) {
        throw fail(503, 'consent_service_unavailable', { detail: e instanceof Error ? e.message : String(e) });
      }
    }
    await getPool().query(`UPDATE health_consent_records SET status = 'REVOKED', revoked_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_consent_records_status_log (status_log_id, org_id, health_consent_record_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'ACTIVE', 'REVOKED', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, id, body?.reason || 'revoked by requester', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status: 'REVOKED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('break-glass')
  async breakGlass(@Body() body: { patient_ref?: string; reason_code?: string; justification?: string; data_categories?: string[] }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = body?.patient_ref?.trim();
    const justification = body?.justification?.trim();
    if (!ref) throw fail(400, 'patient_ref_required');
    if (!justification || justification.length < 10) throw fail(400, 'justification_required');
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const reason = (body?.reason_code || 'EMERGENCY').trim().toUpperCase();
    const categories = Array.isArray(body?.data_categories) ? body.data_categories : [];
    const id = randomUUID();
    const org = first(headers['x-org-id']) || REGISTRY_ORG;
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_break_glass_events (id, org_id, patient_id, requester_org_id, requester_user_id, reason_code, justification, data_categories, created_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::text[], $9)`,
      [id, REGISTRY_ORG, p.id, org, (user && UUID.test(user)) ? user : null, reason, justification, categories, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, reason_code: reason, outcome_code: 'GRANTED', emergency: true, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('fhir/transform')
  async fhirTransform(@Body() body: { patient_ref?: string; resource_type?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = body?.patient_ref?.trim();
    const rt = (body?.resource_type || 'Patient').trim();
    if (!ref) throw fail(400, 'patient_ref_required');
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    const payload = { resourceType: rt, id: p.patient_ref, name: [{ given: [p.given_name], family: p.family_name }], birthDate: p.birth_date, gender: p.sex_code === 'F' ? 'female' : 'male' };
    await getPool().query(
      `INSERT INTO health_fhir_resources (id, org_id, resource_type, resource_id, patient_id, version, status, payload, created_by_user_id) VALUES ($1, $2, $3, $4, $5, 1, 'ACTIVE', $6::jsonb, $7)`,
      [id, REGISTRY_ORG, rt, p.patient_ref, p.id, JSON.stringify(payload), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, resource_type: rt, resource_id: p.patient_ref, payload, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('fhir/metadata')
  async fhirMetadata(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    return sim({
      resourceType: 'CapabilityStatement',
      status: 'active',
      kind: 'instance',
      fhirVersion: '4.0.1',
      format: ['json'],
      rest: [{ mode: 'server', resource: [{ type: 'Patient' }, { type: 'Observation' }, { type: 'Condition' }, { type: 'MedicationRequest' }, { type: 'Encounter' }, { type: 'AllergyIntolerance' }, { type: 'DiagnosticReport' }, { type: 'Claim' }] }],
      sandbox_format_note: FORMAT_NOTE,
    });
  }

  @Post('fhir/resources')
  async createFhirResource(@Body() body: { resource_type?: string; resource_id?: string; patient_ref?: string; payload?: any }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const rt = (body?.resource_type || '').trim();
    if (!rt) throw fail(400, 'resource_type_required');
    const rid = (body?.resource_id || '').trim() || randomUUID();
    const payload = body?.payload || { resourceType: rt, id: rid };
    let patientId: string | null = null;
    if (body?.patient_ref) {
      const p = await patientByRef(body.patient_ref.trim());
      if (!p) throw fail(404, 'patient_not_found');
      patientId = p.id;
    }
    const id = randomUUID();
    const user = first(headers['x-user-id']);
        await getPool().query(

      `INSERT INTO health_fhir_resources (id, org_id, resource_type, resource_id, patient_id, version, status, payload, created_by_user_id) VALUES ($1, $2, $3, $4, $5, 1, 'ACTIVE', $6::jsonb, $7)`,
      [id, REGISTRY_ORG, rt, rid, patientId, JSON.stringify(payload), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, resource_type: rt, resource_id: rid, version: 1, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('fhir/resources/:id')
  async readFhirResource(@Param('id') id: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_resource_id');
    const { rows } = await getPool().query(`SELECT id, resource_type, resource_id, version, status, payload FROM health_fhir_resources WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'resource_not_found');
    return sim({ id: rows[0].id, resource_type: rows[0].resource_type, resource_id: rows[0].resource_id, version: rows[0].version, status: rows[0].status, payload: rows[0].payload, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('fhir/resources')
  async searchFhirResources(
    @Query('resource_type') rt: string | undefined,
    @Query('patient_ref') patientRef: string | undefined,
    @Query('_id') idFilter: string | undefined,
    @Query('_count') count: string | undefined,
    @Query('code') code: string | undefined,
    @Headers() headers: H, @Headers('x-fault-scenario') fault?: string,
  ) {
    allow(headers);
    await injectFault(fault);
    const params: any[] = [REGISTRY_ORG];
    let sql = `SELECT id, resource_type, resource_id, version, status FROM health_fhir_resources WHERE org_id = $1 AND deleted_at IS NULL`;
    if (rt) { params.push(rt.trim()); sql += ` AND resource_type = $${params.length}`; }
    if (idFilter) { params.push(idFilter.trim()); sql += ` AND (id::text = $${params.length} OR resource_id = $${params.length})`; }
    if (patientRef) {
      const p = await patientByRef(patientRef.trim());
      if (p) { params.push(p.id); sql += ` AND patient_id = $${params.length}`; }
    }
    if (code) { params.push(`%${code.trim()}%`); sql += ` AND payload::text ILIKE $${params.length}`; }
    const limit = Math.min(Math.max(parseInt(count || '50', 10) || 50, 1), 500);
    sql += ` ORDER BY created_at DESC LIMIT ${limit}`;
    const { rows } = await getPool().query(sql, params);
    return sim({ resources: rows, total: rows.length, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('fhir/resources/:id/version')
  async versionFhirResource(@Param('id') id: string, @Body() body: { payload?: any; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_resource_id');
    const { rows } = await getPool().query(`SELECT id, resource_type, resource_id, version, payload FROM health_fhir_resources WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'resource_not_found');
    const newVersion = (rows[0].version || 1) + 1;
    const newId = randomUUID();
    const payload = body?.payload || rows[0].payload;
    await getPool().query(
      `INSERT INTO health_fhir_resources (id, org_id, resource_type, resource_id, version, status, payload) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6::jsonb)`,
      [newId, REGISTRY_ORG, rows[0].resource_type, rows[0].resource_id, newVersion, JSON.stringify(payload)],
    );
    return sim({ id: newId, resource_type: rows[0].resource_type, resource_id: rows[0].resource_id, version: newVersion, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('fhir/resources/:id/history')
  async fhirResourceHistory(@Param('id') id: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_resource_id');
    const { rows: head } = await getPool().query(`SELECT resource_id FROM health_fhir_resources WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!head[0]) throw fail(404, 'resource_not_found');
    const rid = head[0].resource_id;
    const { rows } = await getPool().query(`SELECT id, version, status, to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at FROM health_fhir_resources WHERE org_id = $1 AND resource_id = $2 AND deleted_at IS NULL ORDER BY version ASC`, [REGISTRY_ORG, rid]);
    return sim({ resource_id: rid, history: rows, total: rows.length, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('terminology/code-systems')
  async listCodeSystems(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, code, name, version, status FROM health_code_systems WHERE org_id = $1 AND deleted_at IS NULL ORDER BY code LIMIT 500`, [REGISTRY_ORG]);
    return sim({ code_systems: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('terminology/concepts')
  async listConcepts(@Query('system') system: string | undefined, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT c.id, c.code, c.display, c.status, s.code AS system_code
       FROM health_concept_codes c JOIN health_code_systems s ON s.id = c.code_system_id
       WHERE c.org_id = $1 AND c.deleted_at IS NULL AND ($2::text IS NULL OR s.code = $2)
       ORDER BY s.code, c.code LIMIT 500`,
      [REGISTRY_ORG, system || null],
    );
    return sim({ concepts: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('research/approvals')
  async createResearchApproval(@Body() body: { study_ref?: string; title?: string; expires_at?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const studyRef = body?.study_ref?.trim();
    const title = body?.title?.trim();
    if (!studyRef) throw fail(400, 'study_ref_required');
    if (!title) throw fail(400, 'title_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_research_approvals (id, org_id, study_ref, title, status, expires_at)
       VALUES ($1, $2, $3, $4, 'PENDING', $5::timestamptz)`,
      [id, REGISTRY_ORG, studyRef, title, body?.expires_at || null],
    );
    await getPool().query(
      `INSERT INTO health_research_approval_status_log (status_log_id, org_id, health_research_approval_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'PENDING', 'submitted', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, study_ref: studyRef, title, status: 'PENDING', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('research/approvals/:id/decide')
  async decideResearchApproval(@Param('id') id: string, @Body() body: { decision?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_approval_id');
    const decision = (body?.decision || '').trim().toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'REJECTED') throw fail(400, 'invalid_decision');
    const { rows } = await getPool().query(`SELECT id, status FROM health_research_approvals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'approval_not_found');
    if (rows[0].status !== 'PENDING') throw fail(409, 'approval_not_pending');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_research_approvals SET status = $1, approved_by_user_id = $2, updated_at = now() WHERE id = $3 AND org_id = $4`, [decision, (user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_research_approval_status_log (status_log_id, org_id, health_research_approval_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'PENDING', $4, $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, decision, body?.reason || decision.toLowerCase(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status: decision, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('analytics/aggregate')
  async recordAggregate(@Body() body: { metric_code?: string; period_start?: string; period_end?: string; value?: number; sample_count?: number }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const metric = body?.metric_code?.trim();
    if (!metric) throw fail(400, 'metric_code_required');
    if (typeof body?.value !== 'number') throw fail(400, 'value_required');
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO health_analytics_aggregates (id, org_id, metric_code, period_start, period_end, value, sample_count)
       VALUES ($1, $2, $3, $4::timestamptz, $5::timestamptz, $6, $7)`,
      [id, REGISTRY_ORG, metric, body?.period_start || new Date().toISOString(), body?.period_end || new Date().toISOString(), body.value, body?.sample_count || 0],
    );
    return sim({ id, metric_code: metric, value: body.value, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('deletion-requests')
  async createDeletionRequest(@Body() body: { patient_ref?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const ref = body?.patient_ref?.trim();
    if (!ref) throw fail(400, 'patient_ref_required');
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_data_deletion_requests (id, org_id, patient_id, status, requested_by_user_id, created_by_user_id)
       VALUES ($1, $2, $3, 'REQUESTED', $4, $5)`,
      [id, REGISTRY_ORG, p.id, (user && UUID.test(user)) ? user : null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_data_deletion_request_status_log (status_log_id, org_id, health_data_deletion_request_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'REQUESTED', 'requested', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, status: 'REQUESTED', sandbox_format_note: FORMAT_NOTE });
  }
  // --- Referrals and appointments (G-094) ---

  @Post('patients/:patientRef/referrals')
  async createReferral(@Param('patientRef') ref: string, @Body() body: { from_practitioner?: string; to_practitioner?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const from = (body?.from_practitioner || '').trim();
    const to = (body?.to_practitioner || '').trim();
    const reason = (body?.reason || '').trim();
    if (!from) throw fail(400, 'from_practitioner_required');
    if (!to) throw fail(400, 'to_practitioner_required');
    if (!reason) throw fail(400, 'reason_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_referrals (id, org_id, patient_id, from_practitioner, to_practitioner, reason, status_code, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, 'CREATED', $7)`,
      [id, REGISTRY_ORG, p.id, from, to, reason, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_referral_status_log (status_log_id, org_id, health_referral_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'CREATED', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, id, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, status_code: 'CREATED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('referrals/:id/accept')
  async acceptReferral(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_referral_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_referrals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'referral_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_referrals SET status_code = 'ACCEPTED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_referral_status_log (status_log_id, org_id, health_referral_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ACCEPTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'accepted', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'ACCEPTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('referrals/:id/reject')
  async rejectReferral(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_referral_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_referrals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'referral_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_referrals SET status_code = 'REJECTED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_referral_status_log (status_log_id, org_id, health_referral_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'REJECTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'REJECTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('referrals/:id/complete')
  async completeReferral(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_referral_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_referrals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'referral_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_referrals SET status_code = 'COMPLETED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_referral_status_log (status_log_id, org_id, health_referral_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'completed', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'COMPLETED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/appointments')
  async createAppointment(@Param('patientRef') ref: string, @Body() body: { practitioner_code?: string; facility_code?: string; scheduled_at?: string; notes?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const practitioner = (body?.practitioner_code || '').trim();
    const facility = (body?.facility_code || '').trim();
    if (!practitioner) throw fail(400, 'practitioner_code_required');
    if (!facility) throw fail(400, 'facility_code_required');
    const scheduled = body?.scheduled_at ? new Date(body.scheduled_at) : new Date();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_appointments (id, org_id, patient_id, practitioner_code, facility_code, scheduled_at, status_code, notes, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6::timestamptz, 'BOOKED', $7, $8)`,
      [id, REGISTRY_ORG, p.id, practitioner, facility, scheduled.toISOString(), body?.notes || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_appointment_status_log (status_log_id, org_id, health_appointment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'BOOKED', 'booked', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, status_code: 'BOOKED', scheduled_at: scheduled.toISOString(), sandbox_format_note: FORMAT_NOTE });
  }

  @Post('appointments/:id/reschedule')
  async rescheduleAppointment(@Param('id') id: string, @Body() body: { scheduled_at?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_appointment_id');
    if (!body?.scheduled_at) throw fail(400, 'scheduled_at_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_appointments WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'appointment_not_found');
    const user = first(headers['x-user-id']);
    const scheduled = new Date(body.scheduled_at);
    await getPool().query(`UPDATE health_appointments SET status_code = 'RESCHEDULED', scheduled_at = $1::timestamptz, updated_at = now() WHERE id = $2 AND org_id = $3`, [scheduled.toISOString(), id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_appointment_status_log (status_log_id, org_id, health_appointment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'RESCHEDULED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'rescheduled', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'RESCHEDULED', scheduled_at: scheduled.toISOString(), sandbox_format_note: FORMAT_NOTE });
  }

  @Post('appointments/:id/cancel')
  async cancelAppointment(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_appointment_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_appointments WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'appointment_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_appointments SET status_code = 'CANCELLED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_appointment_status_log (status_log_id, org_id, health_appointment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'CANCELLED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'CANCELLED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('appointments/:id/attend')
  async attendAppointment(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_appointment_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_appointments WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'appointment_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_appointments SET status_code = 'ATTENDED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_appointment_status_log (status_log_id, org_id, health_appointment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ATTENDED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'attended', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'ATTENDED', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Medical aid, coverage and claims (G-095) ---

  @Post('medical-aid-schemes')
  async createMedicalAidScheme(@Body() body: { scheme_code?: string; scheme_name?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const code = (body?.scheme_code || '').trim();
    const name = (body?.scheme_name || '').trim();
    if (!code) throw fail(400, 'scheme_code_required');
    if (!name) throw fail(400, 'scheme_name_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO health_medical_aid_schemes (id, org_id, scheme_code, scheme_name) VALUES ($1, $2, $3, $4)`, [id, REGISTRY_ORG, code, name]);
    return sim({ id, scheme_code: code, scheme_name: name, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/medical-aid-members')
  async enrollMedicalAidMember(@Param('patientRef') ref: string, @Body() body: { scheme_id?: string; member_number?: string; effective_from?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const schemeId = (body?.scheme_id || '').trim();
    const number = (body?.member_number || '').trim();
    if (!schemeId || !UUID.test(schemeId)) throw fail(400, 'scheme_id_required');
    if (!number) throw fail(400, 'member_number_required');
    const effective = body?.effective_from ? body.effective_from : new Date().toISOString().slice(0, 10);
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_medical_aid_members (id, org_id, patient_id, scheme_id, member_number, status_code, effective_from) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6::date)`,
      [id, REGISTRY_ORG, p.id, schemeId, number, effective],
    );
    await getPool().query(
      `INSERT INTO health_medical_aid_member_status_log (status_log_id, org_id, health_medical_aid_member_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'enrolled', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, member_number: number, status_code: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medical-aid-members/:id/suspend')
  async suspendMedicalAidMember(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_member_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_medical_aid_members WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'member_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_medical_aid_members SET status_code = 'SUSPENDED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_medical_aid_member_status_log (status_log_id, org_id, health_medical_aid_member_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'SUSPENDED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'SUSPENDED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medical-aid-members/:id/coverage')
  async createCoverage(@Param('id') id: string, @Body() body: { benefit_code?: string; annual_limit?: number; status_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_member_id');
    const { rows: mrows } = await getPool().query(`SELECT id FROM health_medical_aid_members WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!mrows[0]) throw fail(404, 'member_not_found');
    const benefit = (body?.benefit_code || '').trim();
    if (!benefit) throw fail(400, 'benefit_code_required');
    const status = (body?.status_code || 'ACTIVE').trim().toUpperCase();
    const cid = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_coverage (id, org_id, member_id, benefit_code, status_code, annual_limit) VALUES ($1, $2, $3, $4, $5, $6)`,
      [cid, REGISTRY_ORG, id, benefit, status, body?.annual_limit || 0],
    );
    await getPool().query(
      `INSERT INTO health_coverage_status_log (status_log_id, org_id, health_coverage_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, $4, 'coverage created', $5)`,
      [randomUUID(), REGISTRY_ORG, cid, status, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id: cid, member_id: id, benefit_code: benefit, status_code: status, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/claims')
  async submitClaim(@Param('patientRef') ref: string, @Body() body: { member_id?: string; claim_number?: string; total_amount?: number; items?: { item_code?: string; description?: string; quantity?: number; unit_price?: number }[] }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const number = (body?.claim_number || '').trim();
    if (!number) throw fail(400, 'claim_number_required');
    const memberId = (body?.member_id || '').trim() || null;
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_claims (id, org_id, patient_id, member_id, claim_number, status_code, total_amount, created_by_user_id) VALUES ($1, $2, $3, $4::uuid, $5, 'SUBMITTED', $6, $7)`,
      [id, REGISTRY_ORG, p.id, memberId, number, body?.total_amount || 0, (user && UUID.test(user)) ? user : null],
    );
    const items = Array.isArray(body?.items) ? body.items : [];
    for (const it of items) {
      const code = (it?.item_code || '').trim();
      if (!code) continue;
      const qty = it?.quantity || 1;
      const price = it?.unit_price || 0;
      await getPool().query(
        `INSERT INTO health_claim_items (id, org_id, claim_id, item_code, description, quantity, unit_price, amount) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [randomUUID(), REGISTRY_ORG, id, code, it?.description || null, qty, price, qty * price],
      );
    }
    await getPool().query(
      `INSERT INTO health_claim_status_log (status_log_id, org_id, health_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'SUBMITTED', 'submitted', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, claim_number: number, status_code: 'SUBMITTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('claims/:id/adjudicate')
  async adjudicateClaim(@Param('id') id: string, @Body() body: { decision?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const decision = (body?.decision || '').trim().toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'REJECTED') throw fail(400, 'decision_required');
    const reason = (body?.reason || '').trim();
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_claims WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_claims SET status_code = $1, adjudicated_at = now(), updated_at = now() WHERE id = $2 AND org_id = $3`, [decision, id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_claim_status_log (status_log_id, org_id, health_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, decision, reason || decision.toLowerCase(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: decision, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('claims/:id/pay')
  async payClaim(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_claims WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    if (rows[0].status_code !== 'APPROVED') throw fail(409, 'claim_not_approved');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_claims SET status_code = 'PAID', paid_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_claim_status_log (status_log_id, org_id, health_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'PAID', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'paid', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'PAID', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/eligibility-inquiry')
  async eligibilityInquiry(@Param('patientRef') ref: string, @Body() body: { member_id?: string; benefit_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const memberId = (body?.member_id || '').trim();
    if (!memberId || !UUID.test(memberId)) throw fail(400, 'member_id_required');
    const { rows: mrows } = await getPool().query(`SELECT id, status_code FROM health_medical_aid_members WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [memberId, REGISTRY_ORG]);
    if (!mrows[0]) throw fail(404, 'member_not_found');
    const benefit = (body?.benefit_code || '').trim();
    let eligible = mrows[0].status_code === 'ACTIVE';
    let coverage: any[] = [];
    if (eligible && benefit) {
      const { rows: crows } = await getPool().query(`SELECT id, benefit_code, status_code, annual_limit FROM health_coverage WHERE member_id = $1 AND org_id = $2 AND deleted_at IS NULL AND benefit_code = $3`, [memberId, REGISTRY_ORG, benefit]);
      coverage = crows;
      if (crows.length === 0 || crows[0].status_code !== 'ACTIVE') eligible = false;
    }
    return sim({ patient_ref: p.patient_ref, member_id: memberId, benefit_code: benefit || null, eligible, coverage, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('claims/:id/reverse')
  async reverseClaim(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_claims WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    if (rows[0].status_code !== 'PAID') throw fail(409, 'claim_not_paid');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_claims SET status_code = 'REVERSED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_claim_status_log (status_log_id, org_id, health_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'REVERSED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'REVERSED', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Patient rights: delegation, correction, deletion lifecycle (G-096) ---

  @Post('patients/:patientRef/delegations')
  async createDelegation(@Param('patientRef') ref: string, @Body() body: { delegate_ref?: string; scope?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const delegateRef = (body?.delegate_ref || '').trim();
    const scope = (body?.scope || '').trim();
    if (!delegateRef) throw fail(400, 'delegate_ref_required');
    if (!scope) throw fail(400, 'scope_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_patient_delegations (id, org_id, patient_id, delegate_ref, scope, status_code, created_by_user_id) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6)`,
      [id, REGISTRY_ORG, p.id, delegateRef, scope, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_patient_delegation_status_log (status_log_id, org_id, health_patient_delegation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', 'granted', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, delegate_ref: delegateRef, scope, status_code: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('delegations/:id/revoke')
  async revokeDelegation(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_delegation_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_patient_delegations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'delegation_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_patient_delegations SET status_code = 'REVOKED', revoked_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_patient_delegation_status_log (status_log_id, org_id, health_patient_delegation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'REVOKED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'REVOKED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/correction-requests')
  async createCorrectionRequest(@Param('patientRef') ref: string, @Body() body: { target_table?: string; target_id?: string; requested_change?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const table = (body?.target_table || '').trim();
    const targetId = (body?.target_id || '').trim();
    const change = (body?.requested_change || '').trim();
    if (!table) throw fail(400, 'target_table_required');
    if (!targetId || !UUID.test(targetId)) throw fail(400, 'target_id_required');
    if (!change) throw fail(400, 'requested_change_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_correction_requests (id, org_id, patient_id, target_table, target_id, requested_change, status_code, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, 'REQUESTED', $7)`,
      [id, REGISTRY_ORG, p.id, table, targetId, change, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, patient_ref: p.patient_ref, status_code: 'REQUESTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('correction-requests/:id/approve')
  async approveCorrectionRequest(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_correction_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_correction_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'correction_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_correction_requests SET status_code = 'APPROVED', reviewed_by_user_id = $1, reviewed_at = now(), updated_at = now() WHERE id = $2 AND org_id = $3`, [(user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    return sim({ id, status_code: 'APPROVED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('correction-requests/:id/reject')
  async rejectCorrectionRequest(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_correction_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_correction_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'correction_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_correction_requests SET status_code = 'REJECTED', reviewed_by_user_id = $1, reviewed_at = now(), updated_at = now() WHERE id = $2 AND org_id = $3`, [(user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    return sim({ id, status_code: 'REJECTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('deletion-requests/:id/approve')
  async approveDeletionRequest(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_deletion_request_id');
    const { rows } = await getPool().query(`SELECT id, status FROM health_data_deletion_requests WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'deletion_request_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_data_deletion_requests SET status = 'APPROVED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_data_deletion_request_status_log (status_log_id, org_id, health_data_deletion_request_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'APPROVED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status, body?.reason || 'approved', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status: 'APPROVED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('deletion-requests/:id/reject')
  async rejectDeletionRequest(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_deletion_request_id');
    const reason = (body?.reason || '').trim();
    if (!reason) throw fail(400, 'reason_required');
    const { rows } = await getPool().query(`SELECT id, status FROM health_data_deletion_requests WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'deletion_request_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_data_deletion_requests SET status = 'REJECTED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_data_deletion_request_status_log (status_log_id, org_id, health_data_deletion_request_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'REJECTED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status, reason, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status: 'REJECTED', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Terminology full surface (G-098) ---

  @Post('terminology/value-sets')
  async createValueSet(@Body() body: { code?: string; name?: string; code_system_id?: string; status_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const code = (body?.code || '').trim();
    const name = (body?.name || '').trim();
    if (!code) throw fail(400, 'code_required');
    if (!name) throw fail(400, 'name_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_value_sets (id, org_id, code, name, code_system_id, status_code) VALUES ($1, $2, $3, $4, $5::uuid, $6)`,
      [id, REGISTRY_ORG, code, name, body?.code_system_id || null, (body?.status_code || 'DRAFT').trim().toUpperCase()],
    );
    await getPool().query(
      `INSERT INTO health_value_set_status_log (status_log_id, org_id, health_value_set_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, $4, 'created', $5)`,
      [randomUUID(), REGISTRY_ORG, id, (body?.status_code || 'DRAFT').trim().toUpperCase(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, code, name, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('terminology/value-sets')
  async listValueSets(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, code, name, status_code FROM health_value_sets WHERE org_id = $1 AND deleted_at IS NULL ORDER BY code LIMIT 500`, [REGISTRY_ORG]);
    return sim({ value_sets: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('terminology/concept-maps')
  async createConceptMap(@Body() body: { code?: string; name?: string; source_system_id?: string; target_system_id?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const code = (body?.code || '').trim();
    const name = (body?.name || '').trim();
    if (!code) throw fail(400, 'code_required');
    if (!name) throw fail(400, 'name_required');
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO health_concept_maps (id, org_id, code, name, source_system_id, target_system_id, status_code) VALUES ($1, $2, $3, $4, $5::uuid, $6::uuid, 'ACTIVE')`,
      [id, REGISTRY_ORG, code, name, body?.source_system_id || null, body?.target_system_id || null],
    );
    return sim({ id, code, name, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('terminology/concept-maps/:id/entries')
  async addConceptMapEntry(@Param('id') id: string, @Body() body: { source_code?: string; target_code?: string; equivalence?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_concept_map_id');
    const { rows: mrows } = await getPool().query(`SELECT id FROM health_concept_maps WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!mrows[0]) throw fail(404, 'concept_map_not_found');
    const source = (body?.source_code || '').trim();
    const target = (body?.target_code || '').trim();
    if (!source) throw fail(400, 'source_code_required');
    if (!target) throw fail(400, 'target_code_required');
    const eid = randomUUID();
    await getPool().query(
      `INSERT INTO health_concept_map_entries (id, org_id, concept_map_id, source_code, target_code, equivalence) VALUES ($1, $2, $3, $4, $5, $6)`,
      [eid, REGISTRY_ORG, id, source, target, body?.equivalence || 'equivalent'],
    );
    return sim({ id: eid, concept_map_id: id, source_code: source, target_code: target, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('terminology/concept-maps')
  async listConceptMaps(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, code, name, status_code FROM health_concept_maps WHERE org_id = $1 AND deleted_at IS NULL ORDER BY code LIMIT 500`, [REGISTRY_ORG]);
    return sim({ concept_maps: rows, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Terminology depth (lookup, validate-code, translate) (G-098) ---

  @Post('terminology/code-systems/:id/lookup')
  async lookupCode(@Param('id') id: string, @Body() body: { code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_code_system_id');
    const code = (body?.code || '').trim(); if (!code) throw fail(400, 'code_required');
    const { rows: sys } = await getPool().query(`SELECT id, code, name, version FROM health_code_systems WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!sys[0]) throw fail(404, 'code_system_not_found');
    const { rows } = await getPool().query(`SELECT id, code, display, status FROM health_concept_codes WHERE code_system_id=$1 AND org_id=$2 AND code=$3 AND deleted_at IS NULL`, [id, REGISTRY_ORG, code]);
    if (!rows[0]) return sim({ code_system: sys[0], code, found: false, sandbox_format_note: FORMAT_NOTE });
    return sim({ code_system: sys[0], code: rows[0].code, display: rows[0].display, status: rows[0].status, found: true, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('terminology/value-sets/:id/validate-code')
  async validateValueSetCode(@Param('id') id: string, @Body() body: { code?: string; system?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_value_set_id');
    const { rows: vs } = await getPool().query(`SELECT id, code, name, code_system_id FROM health_value_sets WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!vs[0]) throw fail(404, 'value_set_not_found');
    const code = (body?.code || '').trim(); if (!code) throw fail(400, 'code_required');
    // Membership check: code must exist in the linked code system (or any if unlinked).
    let found = false;
    if (vs[0].code_system_id) {
      const { rows } = await getPool().query(`SELECT 1 FROM health_concept_codes WHERE code_system_id=$1 AND code=$2 AND deleted_at IS NULL LIMIT 1`, [vs[0].code_system_id, code]);
      found = rows.length > 0;
    } else {
      const { rows } = await getPool().query(`SELECT 1 FROM health_concept_codes WHERE org_id=$1 AND code=$2 AND deleted_at IS NULL LIMIT 1`, [REGISTRY_ORG, code]);
      found = rows.length > 0;
    }
    return sim({ value_set: { id: vs[0].id, code: vs[0].code }, code, result: found, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('terminology/concept-maps/:id/translate')
  async translateConcept(@Param('id') id: string, @Body() body: { source_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_concept_map_id');
    const { rows: m } = await getPool().query(`SELECT id, code, name FROM health_concept_maps WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!m[0]) throw fail(404, 'concept_map_not_found');
    const source = (body?.source_code || '').trim(); if (!source) throw fail(400, 'source_code_required');
    const { rows } = await getPool().query(`SELECT target_code, equivalence FROM health_concept_map_entries WHERE concept_map_id=$1 AND source_code=$2 LIMIT 1`, [id, source]);
    if (!rows[0]) return sim({ concept_map: m[0], source_code: source, result: false, sandbox_format_note: FORMAT_NOTE });
    return sim({ concept_map: m[0], source_code: source, target_code: rows[0].target_code, equivalence: rows[0].equivalence, result: true, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Adapters (HL7/DICOM/NAM-X simulation) (G-099) ---

  @Post('adapters/messages')
  async receiveAdapterMessage(@Body() body: { protocol_code?: string; message_ref?: string; payload?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const protocol = (body?.protocol_code || '').trim().toUpperCase();
    const ref = (body?.message_ref || '').trim();
    const payload = (body?.payload || '').trim();
    if (!protocol) throw fail(400, 'protocol_code_required');
    if (!ref) throw fail(400, 'message_ref_required');
    if (!payload) throw fail(400, 'payload_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_adapter_messages (id, org_id, protocol_code, message_ref, payload, status_code) VALUES ($1, $2, $3, $4, $5, 'RECEIVED')`,
      [id, REGISTRY_ORG, protocol, ref, payload],
    );
    await getPool().query(
      `INSERT INTO health_adapter_message_status_log (status_log_id, org_id, health_adapter_message_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'RECEIVED', 'received', $4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, protocol_code: protocol, message_ref: ref, status_code: 'RECEIVED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('adapters/messages/:id/process')
  async processAdapterMessage(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_message_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_adapter_messages WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'message_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_adapter_messages SET status_code = 'PROCESSED', processed_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_adapter_message_status_log (status_log_id, org_id, health_adapter_message_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'PROCESSED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'processed', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'PROCESSED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('adapters/messages/:id/fail')
  async failAdapterMessage(@Param('id') id: string, @Body() body: { error_text?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_message_id');
    const error = (body?.error_text || '').trim();
    if (!error) throw fail(400, 'error_text_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_adapter_messages WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'message_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_adapter_messages SET status_code = 'FAILED', error_text = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [error, id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_adapter_message_status_log (status_log_id, org_id, health_adapter_message_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'FAILED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, error, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'FAILED', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('adapters/messages')
  async listAdapterMessages(@Query('protocol_code') protocol: string | undefined, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const params: any[] = [REGISTRY_ORG];
    let sql = `SELECT id, protocol_code, message_ref, status_code, received_at FROM health_adapter_messages WHERE org_id = $1 AND deleted_at IS NULL`;
    if (protocol) { params.push(protocol.trim().toUpperCase()); sql += ` AND protocol_code = $${params.length}`; }
    sql += ` ORDER BY received_at DESC LIMIT 200`;
    const { rows } = await getPool().query(sql, params);
    return sim({ messages: rows, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Clinical care plans, goals, procedures, documents, amendments (G-091) ---

  @Post('patients/:patientRef/care-plans')
  async createCarePlan(@Param('patientRef') ref: string, @Body() body: { title?: string; description?: string; encounter_id?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const title = (body?.title || '').trim(); if (!title) throw fail(400, 'title_required');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_care_plans (id, org_id, patient_id, encounter_id, title, description, status_code, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,$6,'ACTIVE',$7)`, [id, REGISTRY_ORG, p.id, body?.encounter_id || null, title, body?.description || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_care_plan_status_log (status_log_id, org_id, health_care_plan_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, title, status_code: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/care-plans')
  async listCarePlans(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(`SELECT id, title, description, status_code, created_at FROM health_care_plans WHERE org_id=$1 AND patient_id=$2 AND deleted_at IS NULL ORDER BY created_at DESC`, [REGISTRY_ORG, p.id]);
    return sim({ patient_ref: p.patient_ref, care_plans: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('care-plans/:id/complete')
  async completeCarePlan(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_care_plan_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_care_plans WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'care_plan_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_care_plans SET status_code='COMPLETED', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_care_plan_status_log (status_log_id, org_id, health_care_plan_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'COMPLETED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'completed', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'COMPLETED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/goals')
  async createGoal(@Param('patientRef') ref: string, @Body() body: { description?: string; care_plan_id?: string; target_date?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const desc = (body?.description || '').trim(); if (!desc) throw fail(400, 'description_required');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_goals (id, org_id, patient_id, care_plan_id, description, status_code, target_date, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,'PROPOSED',$6::date,$7)`, [id, REGISTRY_ORG, p.id, body?.care_plan_id || null, desc, body?.target_date || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_goal_status_log (status_log_id, org_id, health_goal_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'PROPOSED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, status_code: 'PROPOSED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('goals/:id/achieve')
  async achieveGoal(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_goal_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_goals WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'goal_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_goals SET status_code='ACHIEVED', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_goal_status_log (status_log_id, org_id, health_goal_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'ACHIEVED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'achieved', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'ACHIEVED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/procedures')
  async createProcedure(@Param('patientRef') ref: string, @Body() body: { code?: string; description?: string; encounter_id?: string; performed_on?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const code = (body?.code || '').trim(); if (!code) throw fail(400, 'code_required');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_procedures (id, org_id, patient_id, encounter_id, code, description, status_code, performed_on, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,$6,'PLANNED',$7::date,$8)`, [id, REGISTRY_ORG, p.id, body?.encounter_id || null, code, body?.description || null, body?.performed_on || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_procedure_status_log (status_log_id, org_id, health_procedure_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'PLANNED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, code, status_code: 'PLANNED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('procedures/:id/complete')
  async completeProcedure(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_procedure_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_procedures WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'procedure_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_procedures SET status_code='COMPLETED', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_procedure_status_log (status_log_id, org_id, health_procedure_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'COMPLETED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'completed', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'COMPLETED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/documents')
  async createDocument(@Param('patientRef') ref: string, @Body() body: { document_type?: string; title?: string; content?: string; encounter_id?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const type = (body?.document_type || '').trim(); const title = (body?.title || '').trim();
    if (!type) throw fail(400, 'document_type_required'); if (!title) throw fail(400, 'title_required');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_documents (id, org_id, patient_id, encounter_id, document_type, title, content, status_code, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,$6,$7,'DRAFT',$8)`, [id, REGISTRY_ORG, p.id, body?.encounter_id || null, type, title, body?.content || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_document_status_log (status_log_id, org_id, health_document_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'DRAFT','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, document_type: type, title, status_code: 'DRAFT', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('documents/:id/finalise')
  async finaliseDocument(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_document_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_documents WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'document_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_documents SET status_code='FINAL', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_document_status_log (status_log_id, org_id, health_document_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'FINAL',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'finalised', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'FINAL', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/amendments')
  async createAmendment(@Param('patientRef') ref: string, @Body() body: { target_table?: string; target_id?: string; requested_change?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const table = (body?.target_table || '').trim(); const targetId = (body?.target_id || '').trim(); const change = (body?.requested_change || '').trim();
    if (!table) throw fail(400, 'target_table_required'); if (!targetId || !UUID.test(targetId)) throw fail(400, 'target_id_required'); if (!change) throw fail(400, 'requested_change_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_amendments (id, org_id, patient_id, target_table, target_id, requested_change, status_code, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'REQUESTED',$7)`, [id, REGISTRY_ORG, p.id, table, targetId, change, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, status_code: 'REQUESTED', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Critical results and imaging (G-092) ---

  @Post('diagnostic-results/:id/critical')
  async triggerCriticalResult(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_result_id');
    const { rows } = await getPool().query(`SELECT r.id, o.patient_id FROM health_diagnostic_results r JOIN health_diagnostic_orders o ON o.id=r.order_id WHERE r.id=$1 AND r.org_id=$2 AND r.deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'result_not_found');
    const cid = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_critical_results (id, org_id, result_id, patient_id, status_code) VALUES ($1,$2,$3,$4,'TRIGGERED')`, [cid, REGISTRY_ORG, id, rows[0].patient_id]);
    await getPool().query(`INSERT INTO health_critical_result_status_log (status_log_id, org_id, health_critical_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'TRIGGERED',$4,$5)`, [randomUUID(), REGISTRY_ORG, cid, body?.reason || 'critical result', (user && UUID.test(user)) ? user : null]);
    return sim({ id: cid, result_id: id, status_code: 'TRIGGERED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('critical-results/:id/acknowledge')
  async acknowledgeCriticalResult(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_critical_result_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_critical_results WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'critical_result_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_critical_results SET status_code='ACKNOWLEDGED', acknowledged_by_user_id=$1, acknowledged_at=now(), updated_at=now() WHERE id=$2 AND org_id=$3`, [(user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_critical_result_status_log (status_log_id, org_id, health_critical_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'ACKNOWLEDGED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'acknowledged', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'ACKNOWLEDGED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('critical-results/:id/escalate')
  async escalateCriticalResult(@Param('id') id: string, @Body() body: { reason?: string; escalate_to?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_critical_result_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_critical_results WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'critical_result_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_critical_results SET status_code = 'ESCALATED', updated_at = now() WHERE id = $1 AND org_id = $2`, [id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_critical_result_status_log (status_log_id, org_id, health_critical_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, 'ESCALATED', $5, $6)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'escalated', (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: 'ESCALATED', escalate_to: body?.escalate_to || null, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('critical-results/:id/review')
  async reviewCriticalResult(@Param('id') id: string, @Body() body: { decision?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_critical_result_id');
    const decision = (body?.decision || '').trim().toUpperCase();
    if (decision !== 'CONFIRMED' && decision !== 'DISMISSED') throw fail(400, 'invalid_decision');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_critical_results WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'critical_result_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_critical_results SET status_code = $1, reviewed_by_user_id = $2, reviewed_at = now(), updated_at = now() WHERE id = $3 AND org_id = $4`, [decision, (user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_critical_result_status_log (status_log_id, org_id, health_critical_result_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, decision, body?.reason || decision.toLowerCase(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: decision, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('imaging-studies/:id/report')
  async deliverImagingReport(@Param('id') id: string, @Body() body: { report_text?: string; reported_by?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_imaging_study_id');
    const text = (body?.report_text || '').trim();
    if (!text) throw fail(400, 'report_text_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_imaging_studies WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'imaging_study_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_imaging_studies SET status_code = 'REPORTED', report_text = $1, reported_by = $2, reported_at = now(), updated_at = now() WHERE id = $3 AND org_id = $4`, [text, body?.reported_by || null, id, REGISTRY_ORG]);
    return sim({ id, status_code: 'REPORTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/imaging-studies')
  async createImagingStudy(@Param('patientRef') ref: string, @Body() body: { study_ref?: string; modality_code?: string; order_id?: string; dicom_uid?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const studyRef = (body?.study_ref || '').trim(); const modality = (body?.modality_code || '').trim();
    if (!studyRef) throw fail(400, 'study_ref_required'); if (!modality) throw fail(400, 'modality_code_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO health_imaging_studies (id, org_id, patient_id, order_id, study_ref, modality_code, dicom_uid, status_code) VALUES ($1,$2,$3,$4::uuid,$5,$6,$7,'REQUESTED')`, [id, REGISTRY_ORG, p.id, body?.order_id || null, studyRef, modality, body?.dicom_uid || null]);
    return sim({ id, patient_ref: p.patient_ref, study_ref: studyRef, modality_code: modality, status_code: 'REQUESTED', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Medication interactions (G-093) ---

  @Post('patients/:patientRef/medication-interactions')
  async createMedicationInteraction(@Param('patientRef') ref: string, @Body() body: { medication_a_code?: string; medication_b_code?: string; severity_code?: string; description?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const a = (body?.medication_a_code || '').trim(); const b = (body?.medication_b_code || '').trim();
    if (!a) throw fail(400, 'medication_a_code_required'); if (!b) throw fail(400, 'medication_b_code_required');
    const severity = (body?.severity_code || 'MINOR').trim().toUpperCase();
    const id = randomUUID();
    await getPool().query(`INSERT INTO health_medication_interactions (id, org_id, patient_id, medication_a_code, medication_b_code, severity_code, status_code, description) VALUES ($1,$2,$3,$4,$5,$6,'OPEN',$7)`, [id, REGISTRY_ORG, p.id, a, b, severity, body?.description || null]);
    return sim({ id, patient_ref: p.patient_ref, severity_code: severity, status_code: 'OPEN', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('medication-interactions/:id/review')
  async reviewMedicationInteraction(@Param('id') id: string, @Body() body: { status_code?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_interaction_id');
    const status = (body?.status_code || 'REVIEWED').trim().toUpperCase();
    const { rows } = await getPool().query(`SELECT id FROM health_medication_interactions WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'interaction_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_medication_interactions SET status_code=$1, reviewed_by_user_id=$2, reviewed_at=now(), updated_at=now() WHERE id=$3 AND org_id=$4`, [status, (user && UUID.test(user)) ? user : null, id, REGISTRY_ORG]);
    return sim({ id, status_code: status, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Telehealth and care coordination (G-094) ---

  @Post('patients/:patientRef/telehealth-sessions')
  async createTelehealthSession(@Param('patientRef') ref: string, @Body() body: { practitioner_code?: string; scheduled_at?: string; notes?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const practitioner = (body?.practitioner_code || '').trim(); if (!practitioner) throw fail(400, 'practitioner_code_required');
    const scheduled = body?.scheduled_at ? new Date(body.scheduled_at) : new Date();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_telehealth_sessions (id, org_id, patient_id, practitioner_code, scheduled_at, status_code, notes, created_by_user_id) VALUES ($1,$2,$3,$4,$5::timestamptz,'SCHEDULED',$6,$7)`, [id, REGISTRY_ORG, p.id, practitioner, scheduled.toISOString(), body?.notes || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_telehealth_status_log (status_log_id, org_id, health_telehealth_session_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'SCHEDULED','scheduled',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, status_code: 'SCHEDULED', scheduled_at: scheduled.toISOString(), sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/telehealth-encounters')
  async createTelehealthEncounter(@Param('patientRef') ref: string, @Body() body: { practitioner_code?: string; encounter_type_code?: string; started_at?: string; metadata?: any }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const practitioner = (body?.practitioner_code || '').trim();
    if (!practitioner) throw fail(400, 'practitioner_code_required');
    const type = (body?.encounter_type_code || 'TELEHEALTH').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_encounters (id, org_id, patient_id, facility_code, practitioner_code, encounter_type_code, started_at) VALUES ($1, $2, $3, 'TELEHEALTH', $4, $5, $6::timestamptz)`,
      [id, REGISTRY_ORG, p.id, practitioner, type, body?.started_at || new Date().toISOString()],
    );
    return sim({ id, patient_ref: p.patient_ref, encounter_type_code: type, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/care-coordination')
  async createCareCoordination(@Param('patientRef') ref: string, @Body() body: { coordinator_code?: string; care_plan_id?: string; notes?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const coordinator = (body?.coordinator_code || '').trim();
    if (!coordinator) throw fail(400, 'coordinator_code_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO health_care_tasks (id, org_id, patient_id, title, description, status_code, assigned_to) VALUES ($1, $2, $3, 'Care coordination', $4, 'OPEN', $5)`,
      [id, REGISTRY_ORG, p.id, body?.notes || null, coordinator],
    );
    return sim({ id, patient_ref: p.patient_ref, coordinator_code: coordinator, status_code: 'OPEN', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('telehealth-sessions/:id/complete')
  async completeTelehealthSession(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_telehealth_session_id');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_telehealth_sessions WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'telehealth_session_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_telehealth_sessions SET status_code='COMPLETED', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_telehealth_status_log (status_log_id, org_id, health_telehealth_session_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'COMPLETED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, body?.reason || 'completed', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: 'COMPLETED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/care-tasks')
  async createCareTask(@Param('patientRef') ref: string, @Body() body: { title?: string; description?: string; assigned_to?: string; due_date?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const title = (body?.title || '').trim(); if (!title) throw fail(400, 'title_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO health_care_tasks (id, org_id, patient_id, title, description, status_code, assigned_to, due_date, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'OPEN',$6,$7::date,$8)`, [id, REGISTRY_ORG, p.id, title, body?.description || null, body?.assigned_to || null, body?.due_date || null, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, title, status_code: 'OPEN', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Authorisation flow (G-095) ---

  @Post('patients/:patientRef/authorisations')
  async createAuthorisation(@Param('patientRef') ref: string, @Body() body: { request_code?: string; member_id?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const p = await patientByRef(ref); if (!p) throw fail(404, 'patient_not_found');
    const code = (body?.request_code || '').trim(); if (!code) throw fail(400, 'request_code_required');
        const id = randomUUID();
    const user = first(headers['x-user-id']);
        await getPool().query(`INSERT INTO health_authorisations (id, org_id, patient_id, member_id, request_code, status_code, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,'REQUESTED',$6)`, [id, REGISTRY_ORG, p.id, body?.member_id || null, code, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO health_authorisation_status_log (status_log_id, org_id, health_authorisation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'REQUESTED','requested',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, patient_ref: p.patient_ref, request_code: code, status_code: 'REQUESTED', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('authorisations/:id/decide')
  async decideAuthorisation(@Param('id') id: string, @Body() body: { decision?: string; approved_amount?: number; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_authorisation_id');
    const decision = (body?.decision || '').trim().toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'PARTIAL' && decision !== 'REJECTED') throw fail(400, 'decision_required');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_authorisations WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'authorisation_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_authorisations SET status_code=$1, approved_amount=$2, reason=$3, updated_at=now() WHERE id=$4 AND org_id=$5`, [decision, body?.approved_amount || null, body?.reason || null, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO health_authorisation_status_log (status_log_id, org_id, health_authorisation_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, decision, body?.reason || decision.toLowerCase(), (user && UUID.test(user)) ? user : null]);
    return sim({ id, status_code: decision, sandbox_format_note: FORMAT_NOTE });
  }

  // --- FHIR profiles, validation, Bundle (G-097) ---

  @Post('fhir/validate')
  async validateFhir(@Body() body: { resource_type?: string; payload?: any; profile?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const rt = (body?.resource_type || '').trim(); if (!rt) throw fail(400, 'resource_type_required');
    const payload = body?.payload || {};
    const errors: string[] = [];
    const warnings: string[] = [];
    if (payload.resourceType && payload.resourceType !== rt) errors.push('resourceType_mismatch');
    if (!payload.resourceType) errors.push('missing_resourceType');
    // Required-field checks per resource type (FHIR R4 cardinality 1..*).
    const required: Record<string, string[]> = {
      Patient: ['id'],
      Observation: ['subject', 'code', 'status'],
      Condition: ['subject', 'code', 'clinicalStatus'],
      MedicationRequest: ['subject', 'medicationCodeableConcept', 'status', 'intent'],
      Encounter: ['status', 'class'],
      AllergyIntolerance: ['patient', 'code'],
      DiagnosticReport: ['status', 'code'],
      Claim: ['status', 'type', 'patient', 'created'],
      Bundle: ['type'],
    };
    for (const f of required[rt] || []) {
      if (payload[f] === undefined || payload[f] === null || payload[f] === '') errors.push(`missing_${f}`);
    }
    // Type-specific shape checks.
    if (rt === 'Observation' && payload.valueQuantity && (typeof payload.valueQuantity.value !== 'number')) warnings.push('valueQuantity.value_not_number');
    if (rt === 'Patient' && !Array.isArray(payload.name) && !payload.name) warnings.push('name_absent');
    if (body?.profile) {
      const known = ['BuffrSyntheticPatient', 'BuffrSyntheticObservation'];
      if (!known.includes(body.profile)) warnings.push('unknown_profile');
    }
    return sim({ resource_type: rt, profile: body?.profile || null, valid: errors.length === 0, errors, warnings, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('fhir/bundle')
  async createFhirBundle(@Body() body: { type?: string; entries?: any[] }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const type = (body?.type || 'collection').trim();
    const entries = Array.isArray(body?.entries) ? body.entries : [];
    const isTransaction = type === 'transaction' || type === 'batch';
    const responses: any[] = [];
    const storedEntries: any[] = [];
    for (const e of entries) {
      const method = (e?.request?.method || 'POST').toUpperCase();
      const url = e?.request?.url || '';
      const resource = e?.resource || {};
      const rt = resource.resourceType || url.split('/')[0] || 'Resource';
      const rid = resource.id || randomUUID();
      if (isTransaction && method !== 'GET') {
        const newId = randomUUID();
        await getPool().query(
          `INSERT INTO health_fhir_resources (id, org_id, resource_type, resource_id, version, status, payload) VALUES ($1,$2,$3,$4,1,'ACTIVE',$5::jsonb)`,
          [newId, REGISTRY_ORG, rt, rid, JSON.stringify(resource)],
        );
        storedEntries.push({ resource: { ...resource, id: rid }, fullUrl: `urn:uuid:${newId}` });
        responses.push({ status: '201 Created', location: `${rt}/${rid}`, etag: 'W/"1"' });
      } else {
        storedEntries.push({ resource });
        responses.push({ status: '200 OK' });
      }
    }
    const bundleId = randomUUID();
    await getPool().query(
      `INSERT INTO health_fhir_resources (id, org_id, resource_type, resource_id, version, status, payload) VALUES ($1,$2,'Bundle',$3,1,'ACTIVE',$4::jsonb)`,
      [bundleId, REGISTRY_ORG, bundleId, JSON.stringify({ resourceType: 'Bundle', type, entry: storedEntries })],
    );
    const out: any = { id: bundleId, resource_type: 'Bundle', bundle_type: type, entry_count: entries.length, sandbox_format_note: FORMAT_NOTE };
    if (isTransaction) out.response = { entries: responses };
    return sim(out);
  }

  @Get('fhir/profiles')
  async listFhirProfiles(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const profiles = [
      { name: 'BuffrSyntheticPatient', resource: 'Patient', version: 'R4', required: ['id'], optional: ['name', 'birthDate', 'gender', 'identifier'] },
      { name: 'BuffrSyntheticObservation', resource: 'Observation', version: 'R4', required: ['subject', 'code', 'status'], optional: ['valueQuantity', 'effectiveDateTime', 'category'] },
      { name: 'BuffrSyntheticCondition', resource: 'Condition', version: 'R4', required: ['subject', 'code', 'clinicalStatus'], optional: ['onsetDateTime', 'severity'] },
      { name: 'BuffrSyntheticEncounter', resource: 'Encounter', version: 'R4', required: ['status', 'class'], optional: ['subject', 'period', 'participant'] },
    ];
    return sim({ profiles, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Terminology versioning and expansion (G-098) ---

  @Post('terminology/code-systems/:id/versions')
  async createCodeSystemVersion(@Param('id') id: string, @Body() body: { version?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_code_system_id');
    const { rows } = await getPool().query(`SELECT id, code FROM health_code_systems WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'code_system_not_found');
    const version = (body?.version || '1.0.0').trim();
    await getPool().query(`UPDATE health_code_systems SET version=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [version, id, REGISTRY_ORG]);
    return sim({ id, code: rows[0].code, version, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('terminology/value-sets/:id/expand')
  async expandValueSet(@Param('id') id: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_value_set_id');
    const { rows } = await getPool().query(`SELECT id, code, name FROM health_value_sets WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'value_set_not_found');
    return sim({ value_set: rows[0], expansion: [], total: 0, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Adapters parsing (HL7/DICOM/NAM-X simulation) (G-099) ---

  @Post('adapters/messages/:id/parse')
  async parseAdapterMessage(@Param('id') id: string, @Body() body: { protocol_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_message_id');
    const { rows } = await getPool().query(`SELECT id, protocol_code, payload FROM health_adapter_messages WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'message_not_found');
    const protocol = (body?.protocol_code || rows[0].protocol_code || '').trim().toUpperCase();
    const payload = String(rows[0].payload);
    let parsed: any = { raw: payload };
    if (protocol === 'HL7') {
      const segs = payload.split(/\r\n|\r|\n/).filter(Boolean);
      const segmentNames = segs.map((s) => s.split('|')[0]);
      const pid = segs.find((s) => s.startsWith('PID|'));
      const obx = segs.filter((s) => s.startsWith('OBX|'));
      let patientRef: string | null = null;
      if (pid) { const f = pid.split('|'); patientRef = (f[3] || '').split('^')[0] || null; }
      parsed = {
        segment_count: segs.length,
        segment_types: [...new Set(segmentNames)],
        has_msh: segmentNames.includes('MSH'),
        patient_ref: patientRef,
        observation_count: obx.length,
        message_type: segs[0]?.split('|')[8] || null,
      };
    }
    if (protocol === 'DICOM') {
      const tags = [...payload.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
      const uidMatch = payload.match(/\d+(\.\d+){2,}/);
      parsed = {
        tag_count: tags.length,
        tags: tags.slice(0, 20),
        sop_instance_uid: uidMatch ? uidMatch[0] : null,
        transfer_syntax_present: /Transfer Syntax/i.test(payload),
        simulation: true,
        live_pacs_connection: false,
      };
    }
    if (protocol === 'NAMX' || protocol === 'NAM-X') {
      parsed = {
        simulation: true,
        live_connection: false,
        protocol: 'NAM-X',
        payload_length: payload.length,
        parsed_at: new Date().toISOString(),
      };
    }
    if (protocol === 'FHIR') {
      try { parsed = { valid_json: true, resourceType: JSON.parse(payload).resourceType || null }; }
      catch { parsed = { valid_json: false }; }
    }
    return sim({ id, protocol_code: protocol, parsed, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('adapters/health')
  async adapterHealth(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    return sim({ adapters: ['HL7', 'DICOM', 'FHIR', 'NAM-X'], simulation: true, live_connection: false, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Synthetic MPI matching, review queue and merge history (G-089) ---

  private levenshtein(a: string, b: string): number {
    a = a.toLowerCase(); b = b.toLowerCase();
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let cur = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  private normaliseName(v: string): string {
    return (v || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private nameSimilarity(a: string, b: string): number {
    const na = this.normaliseName(a);
    const nb = this.normaliseName(b);
    if (!na && !nb) return 1;
    if (!na || !nb) return 0;
    const max = Math.max(na.length, nb.length) || 1;
    return 1 - this.levenshtein(na, nb) / max;
  }

  private scorePair(a: PatientRow, b: PatientRow): { score: number; features: Record<string, unknown>; type: string } {
    const features: Record<string, unknown> = {};
    let score = 0;
    if (a.patient_ref === b.patient_ref) {
      features.exact_ref = true;
      return { score: 100, features, type: 'DETERMINISTIC' };
    }
    const givenSim = this.nameSimilarity(a.given_name, b.given_name);
    const familySim = this.nameSimilarity(a.family_name, b.family_name);
    const dobMatch = !!a.birth_date && !!b.birth_date && a.birth_date === b.birth_date;
    const sexMatch = !!a.sex_code && !!b.sex_code && a.sex_code === b.sex_code;
    features.given_similarity = Math.round(givenSim * 100);
    features.family_similarity = Math.round(familySim * 100);
    features.dob_match = dobMatch;
    features.sex_match = sexMatch;
    score += givenSim * 35;
    score += familySim * 35;
    if (dobMatch) score += 20;
    if (sexMatch) score += 10;
    const type = score >= 95 ? 'DETERMINISTIC' : 'PROBABILISTIC';
    return { score: Math.round(score * 100) / 100, features, type };
  }

  @Post('patients/match')
  async matchPatients(@Body() body: { given_name?: string; family_name?: string; birth_date?: string; sex_code?: string; patient_ref?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const gn = (body?.given_name || '').trim();
    const fn = (body?.family_name || '').trim();
    const bd = (body?.birth_date || '').trim();
    const sc = (body?.sex_code || '').trim().toUpperCase();
    const ref = (body?.patient_ref || '').trim().toUpperCase();
    const { rows } = await getPool().query(`SELECT ${PATIENT_COLUMNS} FROM health_patients WHERE org_id = $1 AND deleted_at IS NULL ORDER BY family_name, given_name`, [REGISTRY_ORG]);
    const candidates: Array<{ patient: PatientRow; score: number; features: Record<string, unknown>; match_type: string }> = [];
    const probe: PatientRow = { id: '', patient_ref: ref, given_name: gn, family_name: fn, birth_date: bd, sex_code: sc };
    // Demographic duplicate counts: if more than one patient shares the same
    // given+family+DOB+sex, any match against them is ambiguous (e.g. twins)
    // and must route to manual review instead of an automatic decision.
    const demoCounts = new Map<string, number>();
    for (const r of rows as PatientRow[]) {
      const key = `${this.normaliseName(r.given_name)}|${this.normaliseName(r.family_name)}|${r.birth_date || ''}|${(r.sex_code || '').toUpperCase()}`;
      demoCounts.set(key, (demoCounts.get(key) || 0) + 1);
    }
    for (const r of rows as PatientRow[]) {
      if (ref && r.patient_ref === ref) continue;
      const { score, features, type } = this.scorePair(probe, r);
      let finalType = type;
      let finalScore = score;
      const rKey = `${this.normaliseName(r.given_name)}|${this.normaliseName(r.family_name)}|${r.birth_date || ''}|${(r.sex_code || '').toUpperCase()}`;
      if ((demoCounts.get(rKey) || 0) > 1) {
        finalType = 'PROBABILISTIC';
        finalScore = Math.min(score, 94);
      }
      if (finalScore >= 60) candidates.push({ patient: r, score: finalScore, features, match_type: finalType });
    }
    candidates.sort((x, y) => y.score - x.score);
    // Twins / duplicate candidates: if the top score is shared by more than one
    // candidate, no single deterministic decision is possible. Downgrade those
    // tied candidates to PROBABILISTIC so they route to manual review.
    if (candidates.length > 1 && candidates[0].score === candidates[1].score) {
      for (const c of candidates) {
        if (c.score === candidates[0].score) {
          c.match_type = 'PROBABILISTIC';
          c.score = Math.min(c.score, 94);
        }
      }
    }
    const user = first(headers['x-user-id']);
    const created: string[] = [];
    for (const c of candidates) {
      if (!ref && !gn && !fn) continue;
      let anchorId: string | null = null;
      if (ref) {
        const a = await patientByRef(ref);
        if (a) anchorId = a.id;
      }
      if (!anchorId) continue;
      if (anchorId === c.patient.id) continue;
      const aId = anchorId < c.patient.id ? anchorId : c.patient.id;
      const bId = anchorId < c.patient.id ? c.patient.id : anchorId;
      const existing = await getPool().query(`SELECT id FROM health_patient_matches WHERE org_id = $1 AND patient_a_id = $2 AND patient_b_id = $3 AND deleted_at IS NULL`, [REGISTRY_ORG, aId, bId]);
      if (existing.rows[0]) continue;
      const id = randomUUID();
      const status = c.score >= 90 ? 'CONFIRMED' : 'PENDING';
      await getPool().query(
        `INSERT INTO health_patient_matches (id, org_id, patient_a_id, patient_b_id, match_type_code, score, features, status_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
        [id, REGISTRY_ORG, aId, bId, c.match_type, c.score, JSON.stringify(c.features), status],
      );
      await getPool().query(
        `INSERT INTO health_patient_match_status_log (status_log_id, org_id, health_patient_match_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1, $2, $3, NULL, $4, 'match candidate created', $5)`,
        [randomUUID(), REGISTRY_ORG, id, status, (user && UUID.test(user)) ? user : null],
      );
      created.push(id);
    }
    return sim({ probe: { given_name: gn, family_name: fn, birth_date: bd, sex_code: sc, patient_ref: ref }, candidates, created_match_ids: created, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('match-review')
  async listMatchReview(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('status') status?: string) {
    allow(headers);
    await injectFault(fault);
    const { rows } = await getPool().query(
      `SELECT m.id, m.patient_a_id, m.patient_b_id, m.match_type_code, m.score, m.features, m.status_code, m.reason, m.created_at,
              a.patient_ref AS a_ref, a.given_name AS a_given, a.family_name AS a_family, a.birth_date AS a_dob, a.sex_code AS a_sex,
              b.patient_ref AS b_ref, b.given_name AS b_given, b.family_name AS b_family, b.birth_date AS b_dob, b.sex_code AS b_sex
       FROM health_patient_matches m
       JOIN health_patients a ON a.id = m.patient_a_id
       JOIN health_patients b ON b.id = m.patient_b_id
       WHERE m.org_id = $1 AND m.deleted_at IS NULL
         AND ($2::text IS NULL OR m.status_code = $2)
       ORDER BY m.score DESC, m.created_at DESC LIMIT 500`,
      [REGISTRY_ORG, status || null],
    );
    return sim({ matches: rows, sandbox_format_note: FORMAT_NOTE });
  }

  @Get('match-review/:id')
  async getMatchReview(@Param('id') id: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_match_id');
    const { rows } = await getPool().query(
      `SELECT m.*, a.patient_ref AS a_ref, b.patient_ref AS b_ref FROM health_patient_matches m
       JOIN health_patients a ON a.id = m.patient_a_id JOIN health_patients b ON b.id = m.patient_b_id
       WHERE m.id = $1 AND m.org_id = $2 AND m.deleted_at IS NULL`, [id, REGISTRY_ORG],
    );
    if (!rows[0]) throw fail(404, 'match_not_found');
    return sim({ match: rows[0], sandbox_format_note: FORMAT_NOTE });
  }

  @Post('match-review/:id/decide')
  async decideMatch(@Param('id') id: string, @Body() body: { decision?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_match_id');
    const decision = (body?.decision || '').trim().toUpperCase();
    if (decision !== 'CONFIRMED' && decision !== 'REJECTED') throw fail(400, 'invalid_decision');
    const { rows } = await getPool().query(`SELECT id, status_code FROM health_patient_matches WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'match_not_found');
    if (rows[0].status_code !== 'PENDING' && rows[0].status_code !== 'CONFIRMED') throw fail(409, 'match_not_pending');
    const user = first(headers['x-user-id']);
    const newStatus = decision === 'CONFIRMED' ? 'CONFIRMED' : 'REJECTED';
    await getPool().query(`UPDATE health_patient_matches SET status_code = $1, reviewer_user_id = $2, reviewed_at = now(), reason = $3, updated_at = now() WHERE id = $4 AND org_id = $5`, [newStatus, (user && UUID.test(user)) ? user : null, body?.reason || decision.toLowerCase(), id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_patient_match_status_log (status_log_id, org_id, health_patient_match_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), REGISTRY_ORG, id, rows[0].status_code, newStatus, body?.reason || decision.toLowerCase(), (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, status_code: newStatus, sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/merge')
  async mergePatient(@Param('patientRef') ref: string, @Body() body: { into_ref?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const source = await patientByRef(ref);
    if (!source) throw fail(404, 'patient_not_found');
    const intoRef = (body?.into_ref || '').trim();
    if (!intoRef) throw fail(400, 'into_ref_required');
    const survivor = await patientByRef(intoRef);
    if (!survivor) throw fail(404, 'survivor_not_found');
    if (source.id === survivor.id) throw fail(400, 'cannot_merge_self');
    const user = first(headers['x-user-id']);
    const existing = await getPool().query(`SELECT id FROM health_patient_merges WHERE org_id = $1 AND survivor_id = $2 AND merged_id = $3 AND status_code = 'ACTIVE' AND deleted_at IS NULL`, [REGISTRY_ORG, survivor.id, source.id]);
    if (existing.rows[0]) throw fail(409, 'merge_already_active');
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO health_patient_merges (id, org_id, survivor_id, merged_id, status_code, reason, merged_by_user_id)
       VALUES ($1, $2, $3, $4, 'ACTIVE', $5, $6)`,
      [id, REGISTRY_ORG, survivor.id, source.id, body?.reason || 'merged by operator', (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO health_patient_merge_status_log (status_log_id, org_id, health_patient_merge_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'ACTIVE', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, id, body?.reason || 'merged by operator', (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(`UPDATE health_patients SET deleted_at = now(), updated_at = now() WHERE id = $1 AND org_id = $2`, [source.id, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_patient_status_log (status_log_id, org_id, health_patient_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'MERGED', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, source.id, body?.reason || 'merged into ' + survivor.patient_ref, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, survivor_ref: survivor.patient_ref, merged_ref: source.patient_ref, status_code: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  @Post('patients/:patientRef/unmerge')
  async unmergePatient(@Param('patientRef') ref: string, @Body() body: { merge_id?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const mergeId = (body?.merge_id || '').trim();
    if (!mergeId || !UUID.test(mergeId)) throw fail(400, 'invalid_merge_id');
    const { rows } = await getPool().query(`SELECT id, survivor_id, merged_id, status_code FROM health_patient_merges WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [mergeId, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'merge_not_found');
    if (rows[0].status_code !== 'ACTIVE') throw fail(409, 'merge_not_active');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE health_patient_merges SET status_code = 'UNMERGED', unmerged_by_user_id = $1, unmerged_at = now(), updated_at = now() WHERE id = $2 AND org_id = $3`, [(user && UUID.test(user)) ? user : null, mergeId, REGISTRY_ORG]);
    await getPool().query(
      `INSERT INTO health_patient_merge_status_log (status_log_id, org_id, health_patient_merge_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'ACTIVE', 'UNMERGED', $4, $5)`,
      [randomUUID(), REGISTRY_ORG, mergeId, body?.reason || 'unmerged by operator', (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(`UPDATE health_patients SET deleted_at = NULL, updated_at = now() WHERE id = $1 AND org_id = $2`, [rows[0].merged_id, REGISTRY_ORG]);
    return sim({ id: mergeId, status_code: 'UNMERGED', sandbox_format_note: FORMAT_NOTE });
  }

  @Get('patients/:patientRef/match-history')
  async matchHistory(@Param('patientRef') ref: string, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers);
    await injectFault(fault);
    const p = await patientByRef(ref);
    if (!p) throw fail(404, 'patient_not_found');
    const { rows } = await getPool().query(
      `SELECT m.id, m.survivor_id, m.merged_id, m.status_code, m.reason, m.merged_at, m.unmerged_at,
              s.patient_ref AS survivor_ref, g.patient_ref AS merged_ref
       FROM health_patient_merges m
       JOIN health_patients s ON s.id = m.survivor_id
       JOIN health_patients g ON g.id = m.merged_id
       WHERE m.org_id = $1 AND (m.survivor_id = $2 OR m.merged_id = $2) AND m.deleted_at IS NULL
       ORDER BY m.merged_at DESC`,
      [REGISTRY_ORG, p.id],
    );
    return sim({ patient_ref: p.patient_ref, merges: rows, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Insurance providers (G-103) ---
  @Get('insurance-providers')
  async listInsuranceProviders(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, provider_ref, name, provider_type_code, status, created_at FROM insurance_providers WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500`, [REGISTRY_ORG]);
    return sim({ providers: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-providers')
  async createInsuranceProvider(@Body() body: { provider_ref?: string; name?: string; provider_type_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.provider_ref || '').trim(); const name = (body?.name || '').trim(); const type = (body?.provider_type_code || 'INSURER').trim().toUpperCase();
    if (!ref) throw fail(400, 'provider_ref_required'); if (!name) throw fail(400, 'name_required');
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO insurance_providers (id, org_id, provider_ref, name, provider_type_code, status) VALUES ($1,$2,$3,$4,$5,'ACTIVE')`, [id, REGISTRY_ORG, ref, name, type]);
    await getPool().query(`INSERT INTO insurance_provider_status_log (status_log_id, org_id, insurance_provider_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, provider_ref: ref, name, provider_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Insurance products (G-103) ---
  @Get('insurance-products')
  async listInsuranceProducts(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('product_type_code') productType?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, product_ref, insurance_provider_id, product_line_code, product_type_code, name, benefit_option_code, premium_from, premium_to, currency_code, waiting_period_days, survival_period_days, status FROM insurance_products WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR product_type_code=$2) ORDER BY name LIMIT 500`, [REGISTRY_ORG, productType || null]);
    return sim({ products: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-products')
  async createInsuranceProduct(@Body() body: { product_ref?: string; insurance_provider_id?: string; product_line_code?: string; product_type_code?: string; name?: string; benefit_option_code?: string; premium_from?: number; premium_to?: number; currency_code?: string; waiting_period_days?: number; survival_period_days?: number }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.product_ref || '').trim(); const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'product_ref_required'); if (!name) throw fail(400, 'name_required');
    const line = (body?.product_line_code || 'OMP').trim().toUpperCase(); const type = (body?.product_type_code || 'LIFE_COVER').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO insurance_products (id, org_id, product_ref, insurance_provider_id, product_line_code, product_type_code, name, benefit_option_code, premium_from, premium_to, currency_code, waiting_period_days, survival_period_days, status, created_by_user_id) VALUES ($1,$2,$3,$4::uuid,$5,$6,$7,$8,$9,$10,$11,$12,$13,'ACTIVE',$14)`, [id, REGISTRY_ORG, ref, body?.insurance_provider_id || null, line, type, name, body?.benefit_option_code || null, body?.premium_from ?? null, body?.premium_to ?? null, currency, body?.waiting_period_days ?? null, body?.survival_period_days ?? null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO insurance_product_status_log (status_log_id, org_id, insurance_product_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, product_ref: ref, name, product_line_code: line, product_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Insurance policies (G-106) ---
  @Get('insurance-policies')
  async listInsurancePolicies(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('insured_member_ref') member?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, policy_ref, insured_member_ref, product_line_code, product_type_code, benefit_option_code, start_date, end_date, premium_amount, currency_code, status FROM insurance_policies WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR insured_member_ref=$2) ORDER BY created_at DESC LIMIT 500`, [REGISTRY_ORG, member || null]);
    return sim({ policies: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-policies')
  async createInsurancePolicy(@Body() body: { policy_ref?: string; insured_member_ref?: string; product_line_code?: string; product_type_code?: string; benefit_option_code?: string; start_date?: string; end_date?: string; premium_amount?: number; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.policy_ref || '').trim(); const member = (body?.insured_member_ref || '').trim();
    if (!ref) throw fail(400, 'policy_ref_required'); if (!member) throw fail(400, 'insured_member_ref_required');
    const line = (body?.product_line_code || 'OMP').trim().toUpperCase(); const type = (body?.product_type_code || 'LIFE_COVER').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO insurance_policies (id, org_id, policy_ref, insured_member_ref, product_line_code, product_type_code, benefit_option_code, start_date, end_date, premium_amount, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::date,$9::date,$10,$11,'ACTIVE',$12)`, [id, REGISTRY_ORG, ref, member, line, type, body?.benefit_option_code || null, body?.start_date || new Date().toISOString().slice(0,10), body?.end_date || null, body?.premium_amount ?? 0, currency, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO insurance_policy_status_log (status_log_id, org_id, insurance_policy_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, policy_ref: ref, insured_member_ref: member, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Insurance claims (G-106) ---
  @Get('insurance-claims')
  async listInsuranceClaims(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('claim_status_code') status?: string, @Query('insurance_policy_id') policyId?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, claim_ref, insurance_policy_id, claim_type_code, claim_status_code, incident_date, reported_date, claimed_amount, approved_amount, currency_code, rejection_reason_code, notes, created_at FROM insurance_claims WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR claim_status_code=$2) AND ($3::uuid IS NULL OR insurance_policy_id=$3::uuid) ORDER BY created_at DESC LIMIT 500`, [REGISTRY_ORG, status || null, (policyId && UUID.test(policyId)) ? policyId : null]);
    return sim({ claims: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims')
  async createInsuranceClaim(@Body() body: { claim_ref?: string; insurance_policy_id?: string; claim_type_code?: string; incident_date?: string; claimed_amount?: number; currency_code?: string; impairment_assessment_id?: string; notes?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.claim_ref || '').trim();
    if (!ref) throw fail(400, 'claim_ref_required');
    const policyId = (body?.insurance_policy_id || '').trim();
    if (!policyId || !UUID.test(policyId)) throw fail(400, 'insurance_policy_id_required');
    const type = (body?.claim_type_code || 'DEATH').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO insurance_claims (id, org_id, claim_ref, insurance_policy_id, claim_type_code, claim_status_code, incident_date, reported_date, claimed_amount, currency_code, impairment_assessment_id, notes, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'SUBMITTED',$6::date,CURRENT_DATE,$7,$8,$9::uuid,$10,$11)`, [id, REGISTRY_ORG, ref, policyId, type, body?.incident_date || null, body?.claimed_amount ?? 0, currency, (body?.impairment_assessment_id && UUID.test(body.impairment_assessment_id)) ? body.impairment_assessment_id : null, body?.notes || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO insurance_claim_status_log (status_log_id, org_id, insurance_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'SUBMITTED','claim submitted',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, claim_ref: ref, claim_type_code: type, claim_status_code: 'SUBMITTED', sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims/:id/approve')
  async approveInsuranceClaim(@Param('id') id: string, @Body() body: { approved_amount?: number; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const { rows } = await getPool().query(`SELECT id, claim_status_code, currency_code FROM insurance_claims WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    if (rows[0].claim_status_code !== 'SUBMITTED' && rows[0].claim_status_code !== 'UNDER_REVIEW') throw fail(409, 'invalid_transition');
    const user = first(headers['x-user-id']); const amt = body?.approved_amount ?? null;
    await getPool().query(`UPDATE insurance_claims SET claim_status_code='APPROVED', approved_amount=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [amt, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO insurance_claim_status_log (status_log_id, org_id, insurance_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'APPROVED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].claim_status_code, body?.reason || 'approved', (user && UUID.test(user)) ? user : null]);
    return sim({ id, claim_status_code: 'APPROVED', approved_amount: amt, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims/:id/reject')
  async rejectInsuranceClaim(@Param('id') id: string, @Body() body: { rejection_reason_code?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const reasonCode = (body?.rejection_reason_code || '').trim();
    if (!reasonCode) throw fail(400, 'rejection_reason_code_required');
    const { rows } = await getPool().query(`SELECT id, claim_status_code FROM insurance_claims WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE insurance_claims SET claim_status_code='REJECTED', rejection_reason_code=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [reasonCode, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO insurance_claim_status_log (status_log_id, org_id, insurance_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'REJECTED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].claim_status_code, body?.reason || reasonCode, (user && UUID.test(user)) ? user : null]);
    return sim({ id, claim_status_code: 'REJECTED', rejection_reason_code: reasonCode, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims/:id/pay')
  async payInsuranceClaim(@Param('id') id: string, @Body() body: { reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const { rows } = await getPool().query(`SELECT id, claim_status_code FROM insurance_claims WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    if (rows[0].claim_status_code !== 'APPROVED') throw fail(409, 'invalid_transition');
    const user = first(headers['x-user-id']);
    await getPool().query(`UPDATE insurance_claims SET claim_status_code='PAID', updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO insurance_claim_status_log (status_log_id, org_id, insurance_claim_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'PAID',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].claim_status_code, body?.reason || 'paid', (user && UUID.test(user)) ? user : null]);
    return sim({ id, claim_status_code: 'PAID', sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims/:id/items')
  async addInsuranceClaimItem(@Param('id') id: string, @Body() body: { item_code?: string; description?: string; amount?: number; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const { rows } = await getPool().query(`SELECT id FROM insurance_claims WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    const code = (body?.item_code || '').trim(); if (!code) throw fail(400, 'item_code_required');
    const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const iid = randomUUID();
    await getPool().query(`INSERT INTO insurance_claim_items (id, org_id, insurance_claim_id, item_code, description, amount, currency_code) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [iid, REGISTRY_ORG, id, code, body?.description || null, body?.amount ?? 0, currency]);
    return sim({ id: iid, insurance_claim_id: id, item_code: code, amount: body?.amount ?? 0, currency_code: currency, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('insurance-claims/:id/documents')
  async addInsuranceClaimDocument(@Param('id') id: string, @Body() body: { document_type_code?: string; file_ref?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_claim_id');
    const { rows } = await getPool().query(`SELECT id FROM insurance_claims WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'claim_not_found');
    const type = (body?.document_type_code || '').trim(); const fileRef = (body?.file_ref || '').trim();
    if (!type) throw fail(400, 'document_type_code_required'); if (!fileRef) throw fail(400, 'file_ref_required');
    const user = first(headers['x-user-id']); const did = randomUUID();
    await getPool().query(`INSERT INTO insurance_claim_documents (id, org_id, insurance_claim_id, document_type_code, file_ref, uploaded_by_user_id) VALUES ($1,$2,$3,$4,$5,$6)`, [did, REGISTRY_ORG, id, type, fileRef, (user && UUID.test(user)) ? user : null]);
    return sim({ id: did, insurance_claim_id: id, document_type_code: type, file_ref: fileRef, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Impairment assessments (G-104) ---
  @Get('impairment-assessments')
  async listImpairmentAssessments(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, assessment_ref, insured_member_ref, impairment_type_code, adl_scale_code, assessment_date, total_adl_score, impairment_level_code, outcome_summary, status FROM insurance_impairment_assessments WHERE org_id=$1 AND deleted_at IS NULL ORDER BY assessment_date DESC LIMIT 500`, [REGISTRY_ORG]);
    return sim({ assessments: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('impairment-assessments')
  async createImpairmentAssessment(@Body() body: { assessment_ref?: string; insured_member_ref?: string; impairment_type_code?: string; adl_scale_code?: string; assessment_date?: string; assessor_practitioner_id?: string; outcome_summary?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.assessment_ref || '').trim(); const member = (body?.insured_member_ref || '').trim();
    if (!ref) throw fail(400, 'assessment_ref_required'); if (!member) throw fail(400, 'insured_member_ref_required');
    const type = (body?.impairment_type_code || 'FUNCTIONAL_IMPAIRMENT').trim().toUpperCase(); const scale = (body?.adl_scale_code || 'FUNCTIONAL_IMPAIRMENT').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO insurance_impairment_assessments (id, org_id, assessment_ref, insured_member_ref, impairment_type_code, adl_scale_code, assessment_date, assessor_practitioner_id, total_adl_score, impairment_level_code, outcome_summary, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7::date,$8::uuid,0,NULL,$9,'DRAFT',$10)`, [id, REGISTRY_ORG, ref, member, type, scale, body?.assessment_date || new Date().toISOString().slice(0,10), (body?.assessor_practitioner_id && UUID.test(body.assessor_practitioner_id)) ? body.assessor_practitioner_id : null, body?.outcome_summary || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO insurance_impairment_assessment_status_log (status_log_id, org_id, insurance_impairment_assessment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'DRAFT','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, assessment_ref: ref, insured_member_ref: member, impairment_type_code: type, adl_scale_code: scale, status: 'DRAFT', sandbox_format_note: FORMAT_NOTE });
  }
  @Post('impairment-assessments/:id/adl-scores')
  async addImpairmentAdlScore(@Param('id') id: string, @Body() body: { adl_item_code?: string; score?: number; notes?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_assessment_id');
    const { rows } = await getPool().query(`SELECT id FROM insurance_impairment_assessments WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'assessment_not_found');
    const item = (body?.adl_item_code || '').trim(); if (!item) throw fail(400, 'adl_item_code_required');
    const user = first(headers['x-user-id']); const sid = randomUUID();
    await getPool().query(`INSERT INTO insurance_impairment_adl_scores (id, org_id, insurance_impairment_assessment_id, adl_item_code, score, notes, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (org_id, insurance_impairment_assessment_id, adl_item_code) WHERE deleted_at IS NULL DO UPDATE SET score=EXCLUDED.score, notes=EXCLUDED.notes`, [sid, REGISTRY_ORG, id, item, body?.score ?? 0, body?.notes || null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`UPDATE insurance_impairment_assessments SET total_adl_score = (SELECT COALESCE(SUM(score),0)::int FROM insurance_impairment_adl_scores WHERE insurance_impairment_assessment_id=$1 AND org_id=$2 AND deleted_at IS NULL), updated_at=now() WHERE id=$1 AND org_id=$2`, [id, REGISTRY_ORG]);
    return sim({ id: sid, insurance_impairment_assessment_id: id, adl_item_code: item, score: body?.score ?? 0, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('impairment-assessments/:id/finalise')
  async finaliseImpairmentAssessment(@Param('id') id: string, @Body() body: { impairment_level_code?: string; outcome_summary?: string; reason?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_assessment_id');
    const { rows } = await getPool().query(`SELECT id, status FROM insurance_impairment_assessments WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'assessment_not_found');
    const user = first(headers['x-user-id']); const level = (body?.impairment_level_code || '').trim().toUpperCase() || null;
    await getPool().query(`UPDATE insurance_impairment_assessments SET status='FINALISED', impairment_level_code=COALESCE($1, impairment_level_code), outcome_summary=COALESCE($2, outcome_summary), updated_at=now() WHERE id=$3 AND org_id=$4`, [level, body?.outcome_summary || null, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO insurance_impairment_assessment_status_log (status_log_id, org_id, insurance_impairment_assessment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,'FINALISED',$5,$6)`, [randomUUID(), REGISTRY_ORG, id, rows[0].status, body?.reason || 'finalised', (user && UUID.test(user)) ? user : null]);
    return sim({ id, status: 'FINALISED', impairment_level_code: level, sandbox_format_note: FORMAT_NOTE });
  }

  // --- Investment products (G-105) ---
  @Get('investment-products')
  async listInvestmentProducts(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, product_ref, name, product_type_code, risk_profile_code, currency_code, min_investment, status FROM investment_products WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500`, [REGISTRY_ORG]);
    return sim({ products: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('investment-products')
  async createInvestmentProduct(@Body() body: { product_ref?: string; name?: string; product_type_code?: string; risk_profile_code?: string; currency_code?: string; min_investment?: number }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.product_ref || '').trim(); const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'product_ref_required'); if (!name) throw fail(400, 'name_required');
    const type = (body?.product_type_code || 'UNIT_TRUST').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO investment_products (id, org_id, product_ref, name, product_type_code, risk_profile_code, currency_code, min_investment, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9)`, [id, REGISTRY_ORG, ref, name, type, body?.risk_profile_code || null, currency, body?.min_investment ?? null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO investment_product_status_log (status_log_id, org_id, investment_product_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, product_ref: ref, name, product_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Retirement funds (G-105) ---
  @Get('retirement-funds')
  async listRetirementFunds(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, fund_ref, name, fund_type_code, currency_code, status FROM retirement_funds WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500`, [REGISTRY_ORG]);
    return sim({ funds: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('retirement-funds')
  async createRetirementFund(@Body() body: { fund_ref?: string; name?: string; fund_type_code?: string; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.fund_ref || '').trim(); const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'fund_ref_required'); if (!name) throw fail(400, 'name_required');
    const type = (body?.fund_type_code || 'DEFINED_CONTRIBUTION').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO retirement_funds (id, org_id, fund_ref, name, fund_type_code, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7)`, [id, REGISTRY_ORG, ref, name, type, currency, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO retirement_fund_status_log (status_log_id, org_id, retirement_fund_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, fund_ref: ref, name, fund_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Investment accounts (G-105) ---
  @Get('investment-accounts')
  async listInvestmentAccounts(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('member_ref') member?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, account_ref, member_ref, investment_product_id, retirement_fund_id, risk_profile_code, balance_amount, currency_code, status FROM investment_accounts WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR member_ref=$2) ORDER BY created_at DESC LIMIT 500`, [REGISTRY_ORG, member || null]);
    return sim({ accounts: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('investment-accounts')
  async createInvestmentAccount(@Body() body: { account_ref?: string; member_ref?: string; investment_product_id?: string; retirement_fund_id?: string; risk_profile_code?: string; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.account_ref || '').trim(); const member = (body?.member_ref || '').trim();
    if (!ref) throw fail(400, 'account_ref_required'); if (!member) throw fail(400, 'member_ref_required');
    const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO investment_accounts (id, org_id, account_ref, member_ref, investment_product_id, retirement_fund_id, risk_profile_code, balance_amount, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5::uuid,$6::uuid,$7,0,$8,'ACTIVE',$9)`, [id, REGISTRY_ORG, ref, member, (body?.investment_product_id && UUID.test(body.investment_product_id)) ? body.investment_product_id : null, (body?.retirement_fund_id && UUID.test(body.retirement_fund_id)) ? body.retirement_fund_id : null, body?.risk_profile_code || null, currency, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO investment_account_status_log (status_log_id, org_id, investment_account_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, account_ref: ref, member_ref: member, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Group assurance (G-109) ---
  @Get('group-assurance-schemes')
  async listGroupAssuranceSchemes(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, scheme_ref, name, group_type_code, employer_ref, retirement_fund_id, currency_code, status FROM group_assurance_schemes WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500`, [REGISTRY_ORG]);
    return sim({ schemes: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('group-assurance-schemes')
  async createGroupAssuranceScheme(@Body() body: { scheme_ref?: string; name?: string; group_type_code?: string; employer_ref?: string; retirement_fund_id?: string; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const ref = (body?.scheme_ref || '').trim(); const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'scheme_ref_required'); if (!name) throw fail(400, 'name_required');
    const type = (body?.group_type_code || 'GROUP_LIFE').trim().toUpperCase(); const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO group_assurance_schemes (id, org_id, scheme_ref, name, group_type_code, employer_ref, retirement_fund_id, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7::uuid,$8,'ACTIVE',$9)`, [id, REGISTRY_ORG, ref, name, type, body?.employer_ref || null, (body?.retirement_fund_id && UUID.test(body.retirement_fund_id)) ? body.retirement_fund_id : null, currency, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO group_assurance_scheme_status_log (status_log_id, org_id, group_assurance_scheme_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, scheme_ref: ref, name, group_type_code: type, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }
  @Post('group-assurance-schemes/:id/members')
  async addGroupAssuranceMember(@Param('id') id: string, @Body() body: { member_ref?: string; cover_amount?: number; currency_code?: string }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    if (!UUID.test(id)) throw fail(400, 'invalid_scheme_id');
    const { rows } = await getPool().query(`SELECT id FROM group_assurance_schemes WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (!rows[0]) throw fail(404, 'scheme_not_found');
    const member = (body?.member_ref || '').trim(); if (!member) throw fail(400, 'member_ref_required');
    const currency = (body?.currency_code || 'NAD').trim().toUpperCase(); const mid = randomUUID();
    await getPool().query(`INSERT INTO group_assurance_members (id, org_id, group_assurance_scheme_id, member_ref, cover_amount, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7)`, [mid, REGISTRY_ORG, id, member, body?.cover_amount ?? 0, currency, null]);
    await getPool().query(`INSERT INTO group_assurance_member_status_log (status_log_id, org_id, group_assurance_member_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','enrolled',$4)`, [randomUUID(), REGISTRY_ORG, mid, null]);
    return sim({ id: mid, group_assurance_scheme_id: id, member_ref: member, cover_amount: body?.cover_amount ?? 0, currency_code: currency, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

  // --- Severe illness conditions (G-103/G-106) ---
  @Get('severe-illness-conditions')
  async listSevereIllnessConditions(@Headers() headers: H, @Headers('x-fault-scenario') fault?: string, @Query('category_code') category?: string) {
    allow(headers); await injectFault(fault);
    const { rows } = await getPool().query(`SELECT id, condition_code, name, category_code, severity_tier, survival_period_days, status FROM severe_illness_conditions WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR category_code=$2) ORDER BY name LIMIT 500`, [REGISTRY_ORG, category || null]);
    return sim({ conditions: rows, sandbox_format_note: FORMAT_NOTE });
  }
  @Post('severe-illness-conditions')
  async createSevereIllnessCondition(@Body() body: { condition_code?: string; name?: string; category_code?: string; severity_tier?: string; survival_period_days?: number }, @Headers() headers: H, @Headers('x-fault-scenario') fault?: string) {
    allow(headers); await injectFault(fault);
    const code = (body?.condition_code || '').trim(); const name = (body?.name || '').trim();
    if (!code) throw fail(400, 'condition_code_required'); if (!name) throw fail(400, 'name_required');
    const category = (body?.category_code || 'CANCER').trim().toUpperCase(); const tier = (body?.severity_tier || 'SEVERE').trim().toUpperCase();
    const id = randomUUID(); const user = first(headers['x-user-id']);
    await getPool().query(`INSERT INTO severe_illness_conditions (id, org_id, condition_code, name, category_code, severity_tier, survival_period_days, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8)`, [id, REGISTRY_ORG, code, name, category, tier, body?.survival_period_days ?? null, (user && UUID.test(user)) ? user : null]);
    await getPool().query(`INSERT INTO severe_illness_condition_status_log (status_log_id, org_id, severe_illness_condition_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null]);
    return sim({ id, condition_code: code, name, category_code: category, severity_tier: tier, status: 'ACTIVE', sandbox_format_note: FORMAT_NOTE });
  }

}

@Module({ controllers: [AppController] })
@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });