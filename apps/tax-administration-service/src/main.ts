import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { add, compare, fromMinor, isNegative, mulPercent, sub, toMinor } from '@buffrsandbox/money';

/**
 * Tax administration simulation: synthetic taxpayers, accounts, returns, assessments, payments, refunds, amnesty enrolment and
 * tax clearance, shaped on what the NamRA Annual Report 2023/4 describes. Sandbox only: nothing connects to NamRA or its systems,
 * every amount is synthetic, and the only rate held is the value added tax standard rate the report states.
 * Owns: taxpayers, tax_accounts, tax_returns, tax_assessments, tax_payments, tax_refunds, tax_amnesty_enrolments,
 * tax_clearance_certificates and their status logs (0143). Acts of the revenue authority (assess, decide a refund, issue clearance)
 * need a regulator or platform admin user, or a service call. Accepted is never settled; a reversal is a new row.
 */
const SERVICE_NAME = 'tax-administration-service';
const UPSTREAM_LEDGER = process.env.UPSTREAM_LEDGER || 'http://127.0.0.1:3030';
const UPSTREAM_CONSENTS = process.env.UPSTREAM_CONSENTS || 'http://127.0.0.1:3048';
const UPSTREAM_DIGITAL_ID = process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047';
const UPSTREAM_ESIGNATURES = process.env.UPSTREAM_ESIGNATURES || 'http://127.0.0.1:3043';
/** When set, registering a taxpayer needs a VERIFIED identity verification, and filing needs electronic signature evidence. */
const DIGITAL_ID_REQUIRED = process.env.DIGITAL_ID_REQUIRED === '1';
const SIGNATURE_REQUIRED = process.env.TAX_SIGNATURE_REQUIRED === '1';
const AUTHORITY_ROLES = ['REGULATOR', 'PLATFORM_ADMIN'];

type Headers_ = Record<string, string | undefined>;
type Entity = { table: string; log: string; fk: string; domain: string };
const ENTITY = {
  taxpayer: { table: 'taxpayers', log: 'taxpayer_status_log', fk: 'taxpayer_id', domain: 'taxpayer_status' },
  return: { table: 'tax_returns', log: 'tax_return_status_log', fk: 'tax_return_id', domain: 'tax_return_status' },
  assessment: { table: 'tax_assessments', log: 'tax_assessment_status_log', fk: 'tax_assessment_id', domain: 'tax_assessment_status' },
  payment: { table: 'tax_payments', log: 'tax_payment_status_log', fk: 'tax_payment_id', domain: 'tax_payment_status' },
  refund: { table: 'tax_refunds', log: 'tax_refund_status_log', fk: 'tax_refund_id', domain: 'tax_refund_status' },
  amnesty: { table: 'tax_amnesty_enrolments', log: 'tax_amnesty_enrolment_status_log', fk: 'tax_amnesty_enrolment_id', domain: 'tax_amnesty_status' },
  clearance: { table: 'tax_clearance_certificates', log: 'tax_clearance_certificate_status_log', fk: 'tax_clearance_certificate_id', domain: 'tax_clearance_status' },
  account: { table: 'tax_accounts', log: 'tax_account_status_log', fk: 'tax_account_id', domain: 'tax_account_status' },
} satisfies Record<string, Entity>;
type EntityName = keyof typeof ENTITY;

const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;
const today = () => new Date().toISOString().slice(0, 10);

/** One value of the tax_policy domain. */
async function policy<T>(code: string, fallback: T): Promise<T> {
  const { rows } = await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'tax_policy' AND code = $1 AND active = true`, [code]);
  return rows[0]?.v === undefined || rows[0]?.v === null ? fallback : (rows[0].v as T);
}

/** The acts of the revenue authority: a REGULATOR or PLATFORM_ADMIN user (the platform's decision roles), or a platform service call. */
function requireAuthority(headers: Headers_): void {
  if (headers['x-auth-trust-mode'] === 'service') return;
  if (!headers['x-user-id'] || !AUTHORITY_ROLES.includes(String(headers['x-member-role'] || ''))) {
    throw new ForbiddenException('tax_authority_action_requires_a_regulator_or_platform_admin');
  }
}

/** Moves a record to a new status when the configured transitions allow it, writing the status log row in the same step. */
async function move(entity: EntityName, org: string, id: string, from: string, to: string, reason: string, userId?: string, set = ''): Promise<boolean> {
  const e = ENTITY[entity];
  const allowed = await allowedNext(getPool(), e.domain, from);
  if (!allowed.includes(to)) return false;
  await getPool().query(
    `INSERT INTO ${e.log} (status_log_id, org_id, ${e.fk}, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [randomUUID(), org, id, from, to, reason, userId || null],
  );
  await getPool().query(`UPDATE ${e.table} SET status = $1, updated_at = now()${set} WHERE id = $2 AND org_id = $3`, [to, id, org]);
  return true;
}

async function firstLog(entity: EntityName, org: string, id: string, status: string, reason: string, userId?: string): Promise<void> {
  const e = ENTITY[entity];
  await getPool().query(
    `INSERT INTO ${e.log} (status_log_id, org_id, ${e.fk}, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,$4,$5,$6)`,
    [randomUUID(), org, id, status, reason, userId || null],
  );
}

async function audit(org: string, eventType: string, resourceType: string, resourceId: string, payload: Record<string, unknown>): Promise<void> {
  await recordAuditEvent({ orgId: org, eventType, resourceType, resourceId, payload });
}

/** Posts the double-entry journal for a settled payment or a reversal. A missing ledger leaves the payment settled and says so. */
async function postLedger(org: string, key: string, description: string, sourceId: string, debit: string, credit: string, amount: string): Promise<string | null> {
  try {
    const r = await serviceFetch(`${UPSTREAM_LEDGER}/journals`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': org, 'idempotency-key': key },
      body: JSON.stringify({
        idempotency_key: key, description, source_type: 'TAX', source_id: sourceId,
        postings: [{ account_code: debit, direction: 'DEBIT', amount }, { account_code: credit, direction: 'CREDIT', amount }],
      }),
    });
    if (!r.ok) return null;
    return ((await r.json()) as { id?: string }).id || null;
  } catch {
    return null;
  }
}

async function oneOf(table: string, org: string, id: string): Promise<Record<string, any> | null> {
  const { rows } = await getPool().query(`SELECT * FROM ${table} WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  return rows[0] || null;
}

const amountOf = (v: unknown): string | null => {
  try { return fromMinor(toMinor(v as string | number)); } catch { return null; }
};

@Controller()
class AppController {

  @Post('vat/calculate')
  async calculateVat(@Body() body: { baseAmount?: number; deductibleAmount?: number; currencyCode?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const base = Number(body?.baseAmount ?? 0);
    const deductible = Number(body?.deductibleAmount ?? 0);
    if (!Number.isFinite(base) || !Number.isFinite(deductible) || base < 0 || deductible < 0) return { error: 'invalid_amounts' };
    const rate = await policy<number>('VAT_STANDARD_RATE', 15);
    const taxable = Math.max(0, base - deductible);
    const tax = Math.round(taxable * (rate / 100) * 100) / 100;
    await audit(org, 'VAT_CALCULATED', 'tax_policy', 'VAT_STANDARD_RATE', { base, deductible, taxable, tax, rate });
    return { taxable_amount: taxable, vat_rate: rate, vat_amount: tax, currency_code: body?.currencyCode?.trim().toUpperCase() || 'NAD' };
  }

  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3055, note: 'Simulation. Nothing connects to the Namibia Revenue Agency.' };
  }

  // ---------------------------------------------------------------- taxpayers and accounts
  @Post('taxpayers')
  async register(@Body() body: { legal_name?: string; taxpayer_type_code?: string; id_verification_id?: string; synthetic_party_id?: string; electronic_filer?: boolean }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    if (!body?.legal_name?.trim()) return { error: 'legal_name_required' };
    const types = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'taxpayer_type' AND active = true`)).rows.map((r) => r.code as string);
    if (!body.taxpayer_type_code || !types.includes(body.taxpayer_type_code)) return { error: 'invalid_taxpayer_type_code', valid: types };
    if (DIGITAL_ID_REQUIRED) {
      if (!body.id_verification_id) return { error: 'verified_identity_required' };
      const r = await serviceFetch(`${UPSTREAM_DIGITAL_ID}/verifications/${body.id_verification_id}/check`, { headers: { 'x-org-id': org } }).catch(() => null);
      const check = r && r.ok ? ((await r.json()) as { status?: string }) : null;
      if (check?.status !== 'VERIFIED') return { error: 'identity_not_verified' };
    }
    const id = randomUUID();
    const ref = `SIM-TP-${id.replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    await getPool().query(
      `INSERT INTO taxpayers (id, org_id, taxpayer_ref, taxpayer_type_code, legal_name, synthetic_party_id, id_verification_id, electronic_filer, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'REGISTERED')`,
      [id, org, ref, body.taxpayer_type_code, body.legal_name.trim(), body.synthetic_party_id || null, body.id_verification_id || null, Boolean(body.electronic_filer)],
    );
    await firstLog('taxpayer', org, id, 'REGISTERED', 'registered', userId);
    return { id, taxpayer_ref: ref, status: 'REGISTERED', note: 'Simulated reference. Not a NamRA taxpayer number.' };
  }

  @Get('taxpayers')
  async listTaxpayers(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, taxpayer_ref, taxpayer_type_code, legal_name, electronic_filer, status, registered_at FROM taxpayers WHERE org_id = $1 AND deleted_at IS NULL ORDER BY registered_at DESC`,
      [orgOf(orgId)],
    );
    return { taxpayers: rows };
  }

  @Get('taxpayers/:id')
  async getTaxpayer(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const t = await oneOf('taxpayers', org, id);
    if (!t) return { error: 'taxpayer_not_found' };
    const accounts = await getPool().query(`SELECT id, tax_type_code, status, opened_at FROM tax_accounts WHERE taxpayer_id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
    return { ...t, accounts: accounts.rows };
  }

  @Post('taxpayers/:id/accounts')
  async openAccount(@Param('id') id: string, @Body() body: { tax_type_code?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    if (!(await oneOf('taxpayers', org, id))) return { error: 'taxpayer_not_found' };
    const types = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'tax_type' AND active = true`)).rows.map((r) => r.code as string);
    if (!body?.tax_type_code || !types.includes(body.tax_type_code)) return { error: 'invalid_tax_type_code', valid: types };
    const existing = await getPool().query(`SELECT id FROM tax_accounts WHERE taxpayer_id = $1 AND org_id = $2 AND tax_type_code = $3 AND deleted_at IS NULL`, [id, org, body.tax_type_code]);
    if (existing.rowCount) return { error: 'account_exists', id: existing.rows[0].id };
    const accountId = randomUUID();
    await getPool().query(`INSERT INTO tax_accounts (id, org_id, taxpayer_id, tax_type_code, status) VALUES ($1,$2,$3,$4,'ACTIVE')`, [accountId, org, id, body.tax_type_code]);
    await firstLog('account', org, accountId, 'ACTIVE', 'opened', userId);
    return { id: accountId, tax_type_code: body.tax_type_code, status: 'ACTIVE' };
  }

  // ---------------------------------------------------------------- returns and assessments
  @Post('returns')
  async file(
    @Body() body: { tax_account_id?: string; period_start?: string; period_end?: string; due_date?: string; base_amount?: string | number; deductible_amount?: string | number; tax_amount?: string | number; filing_channel_code?: string; esignature_id?: string; currency_code?: string },
    @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    const account = body?.tax_account_id ? await oneOf('tax_accounts', org, body.tax_account_id) : null;
    if (!account) return { error: 'tax_account_not_found' };
    if (!body.period_start || !body.period_end || !body.due_date || body.period_end < body.period_start) return { error: 'period_and_due_date_required' };
    const base = amountOf(body.base_amount);
    const deductible = amountOf(body.deductible_amount ?? '0.00');
    if (base === null || deductible === null || isNegative(base) || isNegative(deductible)) return { error: 'invalid_amount' };
    let tax: string | null;
    if (account.tax_type_code === 'VALUE_ADDED_TAX') {
      tax = mulPercent(base, String(await policy('VAT_STANDARD_RATE', 15)));
    } else {
      // The sandbox holds no rate for any other tax type, so the filer states the tax.
      tax = amountOf(body.tax_amount);
      if (tax === null) return { error: 'tax_amount_required_for_this_tax_type', note: 'The sandbox holds only the value added tax standard rate.' };
    }
    if (SIGNATURE_REQUIRED) {
      const r = body.esignature_id ? await serviceFetch(`${UPSTREAM_ESIGNATURES}/signatures/${body.esignature_id}/evidence-check`, { headers: { 'x-org-id': org } }).catch(() => null) : null;
      if (!r || !r.ok) return { error: 'signature_evidence_required' };
    }
    const net = sub(tax, deductible);
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO tax_returns (id, org_id, tax_account_id, period_start, period_end, due_date, filing_channel_code, base_amount, tax_amount, deductible_amount, net_amount, currency_code, esignature_id, filed_at, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now(),'DRAFT')`,
      [id, org, account.id, body.period_start, body.period_end, body.due_date, body.filing_channel_code || 'ELECTRONIC_FILING', base, tax, deductible, net, body.currency_code || 'NAD', body.esignature_id || null],
    );
    await firstLog('return', org, id, 'DRAFT', 'created', userId);
    await move('return', org, id, 'DRAFT', 'FILED', 'filed', userId);
    await audit(org, 'TAX_RETURN_FILED', 'tax_return', id, { net_amount: net, late: body.due_date < today() });
    return { id, status: 'FILED', base_amount: base, tax_amount: tax, deductible_amount: deductible, net_amount: net, late: body.due_date < today() };
  }

  @Get('returns')
  async listReturns(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, tax_account_id, period_start, period_end, due_date, base_amount, tax_amount, deductible_amount, net_amount, currency_code, filed_at, status FROM tax_returns WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [orgOf(orgId)],
    );
    return { returns: rows };
  }

  /** The revenue authority assesses a filed return. Penalty and interest are stated by the assessor: the sandbox holds no rate for them. */
  @Post('returns/:id/assessment')
  async assess(@Param('id') id: string, @Body() body: { penalty_amount?: string | number; interest_amount?: string | number; due_date?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const ret = await oneOf('tax_returns', org, id);
    if (!ret) return { error: 'return_not_found' };
    if (ret.status !== 'FILED') return { error: 'invalid_transition', from: ret.status, expected: 'FILED' };
    if (compare(ret.net_amount, '0.00') <= 0) return { error: 'no_tax_due', refund_possible: isNegative(ret.net_amount) };
    const penalty = amountOf(body?.penalty_amount ?? '0.00');
    const interest = amountOf(body?.interest_amount ?? '0.00');
    if (penalty === null || interest === null || isNegative(penalty) || isNegative(interest)) return { error: 'invalid_amount' };
    const capital = fromMinor(toMinor(ret.net_amount));
    const total = add(add(capital, penalty), interest);
    const assessmentId = randomUUID();
    await getPool().query(
      `INSERT INTO tax_assessments (id, org_id, tax_return_id, capital_amount, penalty_amount, interest_amount, total_amount, paid_amount, currency_code, due_date, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'0.00',$8,$9,'ISSUED')`,
      [assessmentId, org, id, capital, penalty, interest, total, ret.currency_code, body?.due_date || ret.due_date],
    );
    await firstLog('assessment', org, assessmentId, 'ISSUED', 'assessed', userId);
    await move('return', org, id, 'FILED', 'ASSESSED', 'assessed', userId);
    await audit(org, 'TAX_ASSESSMENT_ISSUED', 'tax_assessment', assessmentId, { capital_amount: capital, total_amount: total });
    return { id: assessmentId, status: 'ISSUED', capital_amount: capital, penalty_amount: penalty, interest_amount: interest, total_amount: total };
  }

  @Get('assessments')
  async listAssessments(@Headers('x-org-id') orgId?: string, @Query('status') status?: string) {
    const org = orgOf(orgId);
    const { rows } = status
      ? await getPool().query(`SELECT * FROM tax_assessments WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL ORDER BY created_at DESC`, [org, status])
      : await getPool().query(`SELECT * FROM tax_assessments WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { assessments: rows };
  }

  /** Marks an unpaid assessment past its due date as in arrears. `as_at` lets a scenario choose the date. */
  @Post('assessments/:id/arrears')
  async markArrears(@Param('id') id: string, @Body() body: { as_at?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const a = await oneOf('tax_assessments', org, id);
    if (!a) return { error: 'assessment_not_found' };
    const asAt = body?.as_at || today();
    const due = (await getPool().query(`SELECT due_date::text AS d FROM tax_assessments WHERE id = $1 AND org_id = $2`, [id, org])).rows[0].d as string;
    if (due >= asAt) return { error: 'not_past_due', due_date: due };
    if (!(await move('assessment', org, id, a.status, 'IN_ARREARS', 'past_due', userId))) return { error: 'invalid_transition', from: a.status, to: 'IN_ARREARS' };
    return { id, status: 'IN_ARREARS' };
  }

  // ---------------------------------------------------------------- payments
  @Post('assessments/:id/payments')
  async pay(@Param('id') id: string, @Body() body: { amount?: string | number; rail_code?: string; idempotency_key?: string; payment_order_id?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    if (!body?.idempotency_key) return { error: 'idempotency_key_required' };
    const prior = await getPool().query(`SELECT id, status, amount FROM tax_payments WHERE org_id = $1 AND idempotency_key = $2 AND deleted_at IS NULL`, [org, body.idempotency_key]);
    if (prior.rowCount) return { id: prior.rows[0].id, status: prior.rows[0].status, amount: prior.rows[0].amount, idempotent: true };
    const a = await oneOf('tax_assessments', org, id);
    if (!a) return { error: 'assessment_not_found' };
    if (!['ISSUED', 'PART_PAID', 'IN_ARREARS'].includes(a.status)) return { error: 'assessment_not_payable', status: a.status };
    const amount = amountOf(body.amount);
    if (amount === null || compare(amount, '0.00') <= 0) return { error: 'invalid_amount' };
    const remaining = sub(a.total_amount, a.paid_amount);
    if (compare(amount, remaining) > 0) return { error: 'amount_exceeds_balance', balance: remaining };
    if (!body.rail_code) return { error: 'rail_code_required' };
    const paymentId = randomUUID();
    await getPool().query(
      `INSERT INTO tax_payments (id, org_id, tax_assessment_id, payment_kind_code, amount, currency_code, rail_code, payment_order_id, idempotency_key, status)
       VALUES ($1,$2,$3,'PAYMENT',$4,$5,$6,$7,$8,'INITIATED')`,
      [paymentId, org, id, amount, a.currency_code, body.rail_code, body.payment_order_id || null, body.idempotency_key],
    );
    await firstLog('payment', org, paymentId, 'INITIATED', 'initiated', userId);
    return { id: paymentId, status: 'INITIATED', amount, balance_before: remaining };
  }

  /** Rail callbacks and the revenue authority move a payment on. Accepted by the bank is not settled: only SETTLED changes the balance. */
  @Post('payments/:id/status')
  async paymentStatus(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const p = await oneOf('tax_payments', org, id);
    if (!p) return { error: 'payment_not_found' };
    const to = String(body?.status || '');
    const stamp = to === 'ACCEPTED' ? ', accepted_at = now()' : to === 'SETTLED' ? ', settled_at = now()' : '';
    if (!(await move('payment', org, id, p.status, to, body?.reason || to.toLowerCase(), userId, stamp))) {
      return { error: 'invalid_transition', from: p.status, to, allowed: await allowedNext(getPool(), 'tax_payment_status', p.status) };
    }
    if (to === 'SETTLED') {
      const a = await oneOf('tax_assessments', org, p.tax_assessment_id);
      const paid = add(a!.paid_amount, p.amount);
      const next = compare(paid, a!.total_amount) >= 0 ? 'PAID' : 'PART_PAID';
      await getPool().query(`UPDATE tax_assessments SET paid_amount = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [paid, a!.id, org]);
      if (a!.status !== next) await move('assessment', org, a!.id, a!.status, next, 'payment_settled', userId);
      const journal = await postLedger(org, `tax-payment:${id}`, 'Tax payment settled', id, '1000.CASH', '2000.CUSTOMER', p.amount);
      await audit(org, 'TAX_PAYMENT_SETTLED', 'tax_payment', id, { amount: p.amount, assessment_status: next, ledger_journal_id: journal });
      return { id, status: 'SETTLED', paid_amount: paid, assessment_status: next, ledger_journal_id: journal };
    }
    return { id, status: to };
  }

  /** A reversal is a new row that references the settled payment. The original is never edited. */
  @Post('payments/:id/reversal')
  async reverse(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const p = await oneOf('tax_payments', org, id);
    if (!p) return { error: 'payment_not_found' };
    if (p.payment_kind_code !== 'PAYMENT' || p.status !== 'SETTLED') return { error: 'only_a_settled_payment_can_be_reversed', status: p.status };
    const done = await getPool().query(`SELECT id FROM tax_payments WHERE org_id = $1 AND reverses_payment_id = $2 AND deleted_at IS NULL`, [org, id]);
    if (done.rowCount) return { error: 'already_reversed', reversal_id: done.rows[0].id };
    const reversalId = randomUUID();
    await getPool().query(
      `INSERT INTO tax_payments (id, org_id, tax_assessment_id, payment_kind_code, reverses_payment_id, amount, currency_code, rail_code, idempotency_key, settled_at, status)
       VALUES ($1,$2,$3,'REVERSAL',$4,$5,$6,$7,$8,now(),'INITIATED')`,
      [reversalId, org, p.tax_assessment_id, id, p.amount, p.currency_code, p.rail_code, `reversal:${id}`],
    );
    await firstLog('payment', org, reversalId, 'INITIATED', 'reversal_of_' + id, userId);
    await move('payment', org, reversalId, 'INITIATED', 'ACCEPTED', 'reversal_accepted', userId);
    await move('payment', org, reversalId, 'ACCEPTED', 'SETTLED', 'reversal_settled', userId);
    const a = await oneOf('tax_assessments', org, p.tax_assessment_id);
    const paid = sub(a!.paid_amount, p.amount);
    await getPool().query(`UPDATE tax_assessments SET paid_amount = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [paid, a!.id, org]);
    const target = compare(paid, '0.00') === 0 ? 'ISSUED' : 'PART_PAID';
    await getPool().query(`UPDATE tax_assessments SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [target, a!.id, org]);
    await getPool().query(
      `INSERT INTO tax_assessment_status_log (status_log_id, org_id, tax_assessment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,'payment_reversed',$6)`,
      [randomUUID(), org, a!.id, a!.status, target, userId || null],
    );
    const journal = await postLedger(org, `tax-reversal:${id}`, 'Tax payment reversed', reversalId, '2000.CUSTOMER', '1000.CASH', p.amount);
    await audit(org, 'TAX_PAYMENT_REVERSED', 'tax_payment', reversalId, { reverses: id, amount: p.amount });
    return { id: reversalId, reverses_payment_id: id, status: 'SETTLED', paid_amount: paid, assessment_status: target, ledger_journal_id: journal };
  }

  // ---------------------------------------------------------------- refunds
  @Post('returns/:id/refund-claim')
  async claimRefund(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    const ret = await oneOf('tax_returns', org, id);
    if (!ret) return { error: 'return_not_found' };
    if (ret.status !== 'FILED' || !isNegative(ret.net_amount)) return { error: 'no_refund_due', status: ret.status, net_amount: ret.net_amount };
    const amount = sub('0.00', ret.net_amount);
    const refundId = randomUUID();
    await getPool().query(`INSERT INTO tax_refunds (id, org_id, tax_return_id, amount, currency_code, status) VALUES ($1,$2,$3,$4,$5,'CLAIMED')`, [refundId, org, id, amount, ret.currency_code]);
    await firstLog('refund', org, refundId, 'CLAIMED', 'claimed', userId);
    return { id: refundId, status: 'CLAIMED', amount };
  }

  @Post('refunds/:id/decision')
  async decideRefund(@Param('id') id: string, @Body() body: { status?: string; note?: string; payout_transaction_id?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const r = await oneOf('tax_refunds', org, id);
    if (!r) return { error: 'refund_not_found' };
    const to = String(body?.status || '');
    if (to === 'PAID' && !body.payout_transaction_id) return { error: 'payout_transaction_id_required' };
    if (!(await move('refund', org, id, r.status, to, body?.note || to.toLowerCase(), userId))) {
      return { error: 'invalid_transition', from: r.status, to, allowed: await allowedNext(getPool(), 'tax_refund_status', r.status) };
    }
    if (body?.note) await getPool().query(`UPDATE tax_refunds SET verification_note = $1 WHERE id = $2 AND org_id = $3`, [body.note, id, org]);
    if (to === 'PAID') await getPool().query(`UPDATE tax_refunds SET payout_transaction_id = $1 WHERE id = $2 AND org_id = $3`, [body.payout_transaction_id, id, org]);
    await audit(org, 'TAX_REFUND_DECISION', 'tax_refund', id, { status: to });
    return { id, status: to };
  }

  // ---------------------------------------------------------------- amnesty
  @Post('assessments/:id/amnesty')
  async enrolAmnesty(@Param('id') id: string, @Body() body: { window_start?: string; window_end?: string; as_at?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    const a = await oneOf('tax_assessments', org, id);
    if (!a) return { error: 'assessment_not_found' };
    if (a.status !== 'IN_ARREARS') return { error: 'amnesty_applies_to_arrears', status: a.status };
    const start = body?.window_start || (await policy<string>('AMNESTY_WINDOW_START', ''));
    const end = body?.window_end || (await policy<string>('AMNESTY_WINDOW_END', ''));
    const asAt = body?.as_at || today();
    if (!start || !end || asAt < start || asAt > end) return { error: 'amnesty_window_closed', window_start: start, window_end: end, note: 'The real programme ran from 1 April 2023 to 31 October 2024. A scenario supplies its own window.' };
    const taxpayer = (await getPool().query(`SELECT a.taxpayer_id FROM tax_returns r JOIN tax_accounts a ON a.id = r.tax_account_id WHERE r.id = $1 AND r.org_id = $2`, [a.tax_return_id, org])).rows[0];
    const capitalDue = sub(a.capital_amount, a.paid_amount);
    const enrolmentId = randomUUID();
    await getPool().query(
      `INSERT INTO tax_amnesty_enrolments (id, org_id, taxpayer_id, tax_assessment_id, capital_due_amount, waived_penalty_amount, waived_interest_amount, currency_code, window_start, window_end, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ENROLLED')`,
      [enrolmentId, org, taxpayer.taxpayer_id, id, isNegative(capitalDue) ? '0.00' : capitalDue, a.penalty_amount, a.interest_amount, a.currency_code, start, end],
    );
    await firstLog('amnesty', org, enrolmentId, 'ENROLLED', 'enrolled', userId);
    return { id: enrolmentId, status: 'ENROLLED', capital_due_amount: capitalDue, penalty_to_be_written_off: a.penalty_amount, interest_to_be_written_off: a.interest_amount };
  }

  /** Writes off penalty and interest once the capital is settled. */
  @Post('amnesty-enrolments/:id/settle')
  async settleAmnesty(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const e = await oneOf('tax_amnesty_enrolments', org, id);
    if (!e) return { error: 'enrolment_not_found' };
    const a = await oneOf('tax_assessments', org, e.tax_assessment_id);
    if (compare(a!.paid_amount, a!.capital_amount) < 0) return { error: 'capital_not_settled', paid_amount: a!.paid_amount, capital_amount: a!.capital_amount };
    if (!(await move('amnesty', org, id, e.status, 'CAPITAL_SETTLED', 'capital_settled', userId))) return { error: 'invalid_transition', from: e.status };
    await move('amnesty', org, id, 'CAPITAL_SETTLED', 'WAIVER_APPLIED', 'penalties_and_interest_written_off', userId);
    await move('assessment', org, a!.id, a!.status, 'SETTLED_UNDER_AMNESTY', 'amnesty_waiver_applied', userId);
    await audit(org, 'TAX_AMNESTY_WAIVER_APPLIED', 'tax_amnesty_enrolment', id, { waived_penalty_amount: e.waived_penalty_amount, waived_interest_amount: e.waived_interest_amount });
    return { id, status: 'WAIVER_APPLIED', waived_penalty_amount: e.waived_penalty_amount, waived_interest_amount: e.waived_interest_amount };
  }

  // ---------------------------------------------------------------- tax clearance
  @Post('taxpayers/:id/clearance')
  async issueClearance(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers() headers: Headers_ = {}) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const t = await oneOf('taxpayers', org, id);
    if (!t) return { error: 'taxpayer_not_found' };
    const open = await getPool().query(
      `SELECT count(*)::int AS n FROM tax_assessments s JOIN tax_returns r ON r.id = s.tax_return_id JOIN tax_accounts a ON a.id = r.tax_account_id
       WHERE a.taxpayer_id = $1 AND s.org_id = $2 AND s.deleted_at IS NULL AND s.status NOT IN ('PAID', 'SETTLED_UNDER_AMNESTY')`,
      [id, org],
    );
    if (open.rows[0].n > 0) return { error: 'outstanding_assessments', count: open.rows[0].n };
    const days = Number(await policy('CLEARANCE_VALIDITY_DAYS', 90));
    const certificateId = randomUUID();
    const number = `SIM-TC-${certificateId.replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    const issued = new Date();
    const until = new Date(issued.getTime() + days * 86_400_000);
    const hash = createHash('sha256').update(JSON.stringify({ number, taxpayer_ref: t.taxpayer_ref, issued_at: issued.toISOString(), valid_until: until.toISOString() })).digest('hex');
    await getPool().query(
      `INSERT INTO tax_clearance_certificates (id, org_id, taxpayer_id, certificate_number, issued_at, valid_until, content_sha256, status) VALUES ($1,$2,$3,$4,$5,$6,$7,'ISSUED')`,
      [certificateId, org, id, number, issued.toISOString(), until.toISOString(), hash],
    );
    await firstLog('clearance', org, certificateId, 'ISSUED', 'issued', userId);
    await audit(org, 'TAX_CLEARANCE_ISSUED', 'tax_clearance_certificate', certificateId, { certificate_number: number });
    return { id: certificateId, certificate_number: number, valid_until: until.toISOString(), content_sha256: hash, note: 'Simulated certificate. Not issued by NamRA.' };
  }

  @Get('clearance/:id')
  async getClearance(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const c = await oneOf('tax_clearance_certificates', orgOf(orgId), id);
    return c || { error: 'clearance_not_found' };
  }

  /** Shares the certificate as a TAX_CERTIFICATE credential under a granted consent. */
  @Post('clearance/:id/share')
  async shareClearance(@Param('id') id: string, @Body() body: { consent_id?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const c = await oneOf('tax_clearance_certificates', org, id);
    if (!c) return { error: 'clearance_not_found' };
    if (c.status !== 'ISSUED' || new Date(c.valid_until).getTime() < Date.now()) return { error: 'clearance_not_valid', status: c.status };
    if (!body?.consent_id) return { error: 'consent_id_required' };
    const r = await serviceFetch(`${UPSTREAM_CONSENTS}/consents/${body.consent_id}/share`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-org-id': org },
      body: JSON.stringify({ shared_resource_type: 'TAX_CERTIFICATE', shared_resource_ref: id }),
    }).catch(() => null);
    if (!r) return { error: 'consent_service_unavailable' };
    return r.json();
  }

  // ---------------------------------------------------------------- indicators
  /** The plan's compliance indicators, computed from this tenant's synthetic records, beside the targets NamRA published. */
  @Get('kpis')
  async kpis(@Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const pool = getPool();
    const [filed, paid, accounts] = await Promise.all([
      pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE filed_at::date <= due_date)::int AS on_time FROM tax_returns WHERE org_id = $1 AND filed_at IS NOT NULL AND deleted_at IS NULL`, [org]),
      pool.query(
        `SELECT count(*)::int AS total, count(*) FILTER (WHERE status IN ('PAID','SETTLED_UNDER_AMNESTY') AND NOT EXISTS (SELECT 1 FROM tax_payments p WHERE p.tax_assessment_id = a.id AND p.payment_kind_code = 'PAYMENT' AND p.settled_at::date > a.due_date))::int AS on_time
         FROM tax_assessments a WHERE org_id = $1 AND deleted_at IS NULL`, [org]),
      pool.query(`SELECT (SELECT count(*)::int FROM taxpayers WHERE org_id = $1 AND deleted_at IS NULL) AS taxpayers, (SELECT count(*)::int FROM taxpayers WHERE org_id = $1 AND electronic_filer AND deleted_at IS NULL) AS e_filers`, [org]),
    ]);
    const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 1000) / 10);
    const targets = (await pool.query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'revenue_performance_indicator' AND code IN ('ON_TIME_FILING_RATE','ON_TIME_PAYMENT_RATE') AND active = true`)).rows;
    return {
      on_time_filing_rate_percent: pct(filed.rows[0].on_time, filed.rows[0].total),
      on_time_payment_rate_percent: pct(paid.rows[0].on_time, paid.rows[0].total),
      registered_taxpayers: accounts.rows[0].taxpayers,
      electronic_filers: accounts.rows[0].e_filers,
      published_targets: targets.map((t) => ({ code: t.code, label: t.label, ...t.metadata })),
      note: 'Computed from synthetic records in this tenant. The published targets are NamRA plan targets, shown for comparison only.',
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'tax-administration-service', port: 3055, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
