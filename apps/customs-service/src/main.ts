import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { add, compare, fromMinor, isNegative, mulPercent, sub, toMinor } from '@buffrsandbox/money';

/**
 * Customs and trade verification simulation: synthetic traders, declarations identified by a Unique Consignment Reference, duties,
 * release events, export proceeds, and the reconciliation of bank payments against customs declarations that the NamRA Annual Report
 * 2023/4 (section 3.4) describes for the Trade Verification System. Sandbox only: nothing connects to NamRA, ASYCUDAWorld or any bank.
 * The sandbox holds no tariff, so the assessor states each duty rate. Owns: customs_traders, customs_declarations, customs_duties,
 * customs_release_events, trade_verification_events, export_proceeds and their status logs (0144).
 */
const SERVICE_NAME = 'customs-service';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const AUTHORITY_ROLES = ['REGULATOR', 'PLATFORM_ADMIN'];

type Headers_ = Record<string, string | undefined>;
const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;
const today = () => new Date().toISOString().slice(0, 10);

function requireAuthority(headers: Headers_): void {
  if (headers['x-auth-trust-mode'] === 'service') return;
  if (!headers['x-user-id'] || !AUTHORITY_ROLES.includes(String(headers['x-member-role'] || ''))) {
    throw new ForbiddenException('customs_authority_action_requires_a_regulator_or_platform_admin');
  }
}

async function policy<T>(domain: string, code: string, fallback: T): Promise<T> {
  const { rows } = await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = $1 AND code = $2 AND active = true`, [domain, code]);
  return rows[0]?.v === undefined || rows[0]?.v === null ? fallback : (rows[0].v as T);
}

async function codes(domain: string): Promise<string[]> {
  return (await getPool().query(`SELECT code FROM type_definition WHERE domain = $1 AND active = true ORDER BY sort_order`, [domain])).rows.map((r) => r.code as string);
}

const amountOf = (v: unknown): string | null => {
  try { return fromMinor(toMinor(v as string | number)); } catch { return null; }
};

/** Moves a declaration (or other logged record) on when configuration allows it, writing the status log row. */
async function move(kind: 'declaration' | 'trader' | 'proceeds', org: string, id: string, from: string, to: string, reason: string, userId?: string): Promise<boolean> {
  const map = {
    declaration: { table: 'customs_declarations', log: 'customs_declaration_status_log', fk: 'customs_declaration_id', domain: 'customs_declaration_status' },
    trader: { table: 'customs_traders', log: 'customs_trader_status_log', fk: 'customs_trader_id', domain: 'customs_trader_status' },
    proceeds: { table: 'export_proceeds', log: 'export_proceed_status_log', fk: 'export_proceeds_id', domain: 'export_proceeds_status' },
  }[kind];
  if (!(await allowedNext(getPool(), map.domain, from)).includes(to)) return false;
  await getPool().query(`INSERT INTO ${map.log} (status_log_id, org_id, ${map.fk}, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), org, id, from, to, reason, userId || null]);
  await getPool().query(`UPDATE ${map.table} SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
  return true;
}

async function release(org: string, declarationId: string, event: string): Promise<void> {
  await getPool().query(`INSERT INTO customs_release_events (id, org_id, customs_declaration_id, event_code) VALUES ($1,$2,$3,$4)`, [randomUUID(), org, declarationId, event]);
}

async function declaration(org: string, id: string): Promise<Record<string, any> | null> {
  const { rows } = await getPool().query(`SELECT * FROM customs_declarations WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  return rows[0] || null;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3056, note: 'Simulation. Nothing connects to the Namibia Revenue Agency or any customs system.' };
  }

  @Post('traders')
  async registerTrader(@Body() body: { legal_name?: string; approved_exporter?: boolean; taxpayer_id?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    if (!body?.legal_name?.trim()) return { error: 'legal_name_required' };
    const id = randomUUID();
    const ref = `SIM-TR-${id.replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    await getPool().query(
      `INSERT INTO customs_traders (id, org_id, trader_ref, taxpayer_id, legal_name, approved_exporter, status) VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE')`,
      [id, org, ref, body.taxpayer_id || null, body.legal_name.trim(), Boolean(body.approved_exporter)],
    );
    await getPool().query(`INSERT INTO customs_trader_status_log (status_log_id, org_id, customs_trader_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','registered',$4)`, [randomUUID(), org, id, userId || null]);
    return { id, trader_ref: ref, status: 'ACTIVE', note: 'Simulated trader identification number.' };
  }

  @Get('traders')
  async listTraders(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(`SELECT id, trader_ref, legal_name, approved_exporter, status, created_at FROM customs_traders WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [orgOf(orgId)]);
    return { traders: rows };
  }

  @Post('declarations')
  async lodge(
    @Body() body: { customs_trader_id?: string; regime_code?: string; border_post_code?: string; goods_description?: string; tariff_code?: string; declared_value_amount?: string | number; currency_code?: string; unique_consignment_ref?: string },
    @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    const trader = body?.customs_trader_id ? (await getPool().query(`SELECT id, status FROM customs_traders WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [body.customs_trader_id, org])).rows[0] : null;
    if (!trader) return { error: 'trader_not_found' };
    if (trader.status !== 'ACTIVE') return { error: 'trader_not_active', status: trader.status };
    const [regimes, posts] = await Promise.all([codes('customs_regime'), codes('border_post')]);
    if (!body.regime_code || !regimes.includes(body.regime_code)) return { error: 'invalid_regime_code', valid: regimes };
    if (!body.border_post_code || !posts.includes(body.border_post_code)) return { error: 'invalid_border_post_code', valid: posts };
    const value = amountOf(body.declared_value_amount);
    if (value === null || compare(value, '0.00') <= 0 || !body.goods_description?.trim()) return { error: 'declared_value_and_goods_description_required' };
    const id = randomUUID();
    const ucr = body.unique_consignment_ref?.trim() || `SIM-UCR-${id.replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    const dup = await getPool().query(`SELECT 1 FROM customs_declarations WHERE org_id = $1 AND unique_consignment_ref = $2 AND deleted_at IS NULL`, [org, ucr]);
    if (dup.rowCount) return { error: 'unique_consignment_ref_exists', unique_consignment_ref: ucr };
    await getPool().query(
      `INSERT INTO customs_declarations (id, org_id, customs_trader_id, unique_consignment_ref, regime_code, border_post_code, tariff_code, goods_description, declared_value_amount, currency_code, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'LODGED')`,
      [id, org, trader.id, ucr, body.regime_code, body.border_post_code, body.tariff_code || null, body.goods_description.trim(), value, body.currency_code || 'NAD'],
    );
    await getPool().query(`INSERT INTO customs_declaration_status_log (status_log_id, org_id, customs_declaration_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'LODGED','lodged',$4)`, [randomUUID(), org, id, userId || null]);
    await release(org, id, 'LODGED');
    return { id, unique_consignment_ref: ucr, status: 'LODGED', declared_value_amount: value };
  }

  @Get('declarations')
  async list(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, unique_consignment_ref, regime_code, border_post_code, declared_value_amount, currency_code, status, created_at FROM customs_declarations WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [orgOf(orgId)],
    );
    return { declarations: rows };
  }

  @Get('declarations/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const d = await declaration(org, id);
    if (!d) return { error: 'declaration_not_found' };
    const [duties, events, verifications] = await Promise.all([
      getPool().query(`SELECT duty_type_code, rate_percent, duty_amount, currency_code FROM customs_duties WHERE customs_declaration_id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]),
      getPool().query(`SELECT event_code, occurred_at FROM customs_release_events WHERE customs_declaration_id = $1 AND org_id = $2 ORDER BY occurred_at`, [id, org]),
      getPool().query(`SELECT result_code, expected_amount, observed_amount, variance_amount, created_at FROM trade_verification_events WHERE customs_declaration_id = $1 AND org_id = $2 ORDER BY created_at`, [id, org]),
    ]);
    return { ...d, duties: duties.rows, events: events.rows, verifications: verifications.rows };
  }

  /** The assessor states each duty rate: the sandbox holds no tariff. Value added tax on imports defaults to the standard rate. */
  @Post('declarations/:id/assessment')
  async assess(@Param('id') id: string, @Body() body: { duties?: Array<{ duty_type_code: string; rate_percent?: string | number }> }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const d = await declaration(org, id);
    if (!d) return { error: 'declaration_not_found' };
    if (d.status !== 'LODGED') return { error: 'invalid_transition', from: d.status, expected: 'LODGED' };
    const types = await codes('customs_duty_type');
    const vat = await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'tax_policy' AND code = 'VAT_STANDARD_RATE' AND active = true`);
    const lines: Array<{ type: string; rate: string; amount: string }> = [];
    for (const duty of body?.duties || []) {
      if (!types.includes(duty.duty_type_code)) return { error: 'invalid_duty_type_code', valid: types };
      let rate: string | null = null;
      if (duty.rate_percent !== undefined) rate = amountOf(duty.rate_percent);
      else if (duty.duty_type_code === 'VALUE_ADDED_TAX_ON_IMPORT' && vat.rows[0]) rate = String(vat.rows[0].v);
      if (rate === null) return { error: 'rate_percent_required', duty_type_code: duty.duty_type_code };
      lines.push({ type: duty.duty_type_code, rate, amount: mulPercent(d.declared_value_amount, rate) });
    }
    for (const l of lines) {
      await getPool().query(`INSERT INTO customs_duties (id, org_id, customs_declaration_id, duty_type_code, rate_percent, duty_amount, currency_code) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), org, id, l.type, l.rate, l.amount, d.currency_code]);
    }
    await move('declaration', org, id, 'LODGED', 'ASSESSED', 'assessed', userId);
    await release(org, id, 'ASSESSED');
    const total = lines.reduce((t, l) => add(t, l.amount), '0.00');
    return { id, status: 'ASSESSED', duties: lines, total_duty_amount: total, note: 'Simulation: duties are computed on the declared value.' };
  }

  /** Pays the duties and releases the goods. Each step is an immutable event, which gives the time to release. */
  @Post('declarations/:id/status')
  async status(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const d = await declaration(org, id);
    if (!d) return { error: 'declaration_not_found' };
    const to = String(body?.status || '');
    if (!(await move('declaration', org, id, d.status, to, body?.reason || to.toLowerCase(), userId))) {
      return { error: 'invalid_transition', from: d.status, to, allowed: await allowedNext(getPool(), 'customs_declaration_status', d.status) };
    }
    if (['PAID', 'RELEASED'].includes(to)) await release(org, id, to);
    if (to === 'RELEASED' && d.regime_code === 'EXPORT') {
      const days = Number(await policy('customs_policy', 'EXPORT_PROCEEDS_DUE_DAYS', 30));
      const due = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
      const proceedsId = randomUUID();
      await getPool().query(`INSERT INTO export_proceeds (id, org_id, customs_declaration_id, expected_amount, currency_code, due_date, status) VALUES ($1,$2,$3,$4,$5,$6,'EXPECTED')`, [proceedsId, org, id, d.declared_value_amount, d.currency_code, due]);
      await getPool().query(`INSERT INTO export_proceed_status_log (status_log_id, org_id, export_proceeds_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'EXPECTED','export_released',$4)`, [randomUUID(), org, proceedsId, userId || null]);
      return { id, status: to, export_proceeds_id: proceedsId, export_proceeds_due: due };
    }
    return { id, status: to };
  }

  @Post('export-proceeds/:id/receipt')
  async receipt(@Param('id') id: string, @Body() body: { amount?: string | number }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const p = (await getPool().query(`SELECT * FROM export_proceeds WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
    if (!p) return { error: 'export_proceeds_not_found' };
    const amount = amountOf(body?.amount);
    if (amount === null || compare(amount, '0.00') <= 0) return { error: 'invalid_amount' };
    const received = add(p.received_amount, amount);
    const to = compare(received, p.expected_amount) >= 0 ? 'REPATRIATED' : 'PART_RECEIVED';
    await getPool().query(`UPDATE export_proceeds SET received_amount = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [received, id, org]);
    if (!(await move('proceeds', org, id, p.status, to, 'proceeds_received', userId))) return { error: 'invalid_transition', from: p.status, to };
    return { id, status: to, received_amount: received, expected_amount: p.expected_amount };
  }

  /**
   * Reconciles a declaration against the bank payment that carries its Unique Consignment Reference (or the stated bank transaction id).
   * The result is an immutable event. Flagged results are for a supervisor: nothing here blocks a payment or decides an offence.
   */
  @Post('declarations/:id/verification')
  async verify(@Param('id') id: string, @Body() body: { bank_transaction_id?: string; as_at?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const d = await declaration(org, id);
    if (!d) return { error: 'declaration_not_found' };
    const expected = fromMinor(toMinor(d.declared_value_amount));
    let result = 'PAYMENT_NOT_FOUND';
    let observed: string | null = null;
    let bankTransactionId: string | null = null;
    const bank = await serviceFetch(`${UPSTREAM_BANK}/transactions?limit=100`, { headers: { 'x-org-id': org } }).catch(() => null);
    if (!bank || !bank.ok) return { error: 'bank_unavailable' };
    const rows = ((await bank.json()) as { data?: Array<{ id: string; amount: string; description?: string }> }).data || [];
    const hit = rows.find((t) => (body?.bank_transaction_id && t.id === body.bank_transaction_id) || (t.description || '').includes(d.unique_consignment_ref));
    if (hit) {
      observed = fromMinor(toMinor(hit.amount));
      bankTransactionId = hit.id;
      const variance = sub(observed, expected);
      const tolerance = String(await policy('customs_policy', 'VERIFICATION_TOLERANCE_PERCENT', 0));
      const allowed = mulPercent(expected, tolerance);
      result = compare(isNegative(variance) ? sub('0.00', variance) : variance, allowed) <= 0 ? 'MATCHED' : isNegative(variance) ? 'AMOUNT_MISMATCH' : 'UNDERVALUATION_SUSPECTED';
    } else if (d.regime_code === 'EXPORT') {
      const p = (await getPool().query(`SELECT status, due_date::text AS due FROM export_proceeds WHERE customs_declaration_id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
      if (p && p.status !== 'REPATRIATED' && p.due < (body?.as_at || today())) result = 'EXPORT_PROCEEDS_OUTSTANDING';
    }
    const variance = observed === null ? null : sub(observed, expected);
    const eventId = randomUUID();
    await getPool().query(
      `INSERT INTO trade_verification_events (id, org_id, customs_declaration_id, bank_transaction_id, expected_amount, observed_amount, variance_amount, currency_code, result_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [eventId, org, id, bankTransactionId, expected, observed, variance, d.currency_code, result],
    );
    await recordAuditEvent({ orgId: org, eventType: 'TRADE_VERIFICATION_RESULT', resourceType: 'customs_declaration', resourceId: id, payload: { result_code: result } });
    return { id: eventId, result_code: result, expected_amount: expected, observed_amount: observed, variance_amount: variance, flagged: result !== 'MATCHED', note: 'Advisory. A supervisor decides what a flagged result means.' };
  }

  /** Average minutes from lodgement to release per border post, beside the Port of Walvis Bay reference from the Time Release Study. */
  @Get('time-release')
  async timeRelease(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT d.border_post_code, count(*)::int AS released,
              round(avg(extract(epoch FROM (r.occurred_at - l.occurred_at)) / 60))::int AS average_minutes
       FROM customs_declarations d
       JOIN customs_release_events l ON l.customs_declaration_id = d.id AND l.event_code = 'LODGED'
       JOIN customs_release_events r ON r.customs_declaration_id = d.id AND r.event_code = 'RELEASED'
       WHERE d.org_id = $1 AND d.deleted_at IS NULL GROUP BY d.border_post_code ORDER BY d.border_post_code`,
      [orgOf(orgId)],
    );
    const reference = Number(await policy('customs_policy', 'PORT_RELEASE_REFERENCE_MINUTES', 0));
    return { border_posts: rows, port_of_walvis_bay_reference_minutes: reference, note: 'Reference from the NamRA Time Release Study (December 2023). The sandbox figures are synthetic.' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'customs-service', port: 3056, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
