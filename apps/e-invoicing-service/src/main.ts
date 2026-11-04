import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { add, compare, fromMinor, mulPercent, sub, sum, toMinor } from '@buffrsandbox/money';

/**
 * E-invoicing simulation. No mandate exists (config einvoice_policy MANDATE_STATUS). What a document must contain is the Value-Added Tax Act
 * 2000, section 21, 22 and Schedule VI; the electronic record rests on the Electronic Transactions Act 4 of 2019. The planned near-real-time
 * reporting to NamRA is reported but unconfirmed, and its channel here is the sandbox's own.
 * Owns: einvoice_submissions, einvoice_validation_events and the submission status log (0145). A valid invoice is reported at once;
 * GET /vat-summary gives a supplier's output tax so a return can be filed from it.
 */
const SERVICE_NAME = 'e-invoicing-service';
const UPSTREAM_TAX = process.env.UPSTREAM_TAX || 'http://127.0.0.1:3055';
const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;

const amountOf = (v: unknown): string | null => {
  try { return fromMinor(toMinor(v as string | number)); } catch { return null; }
};

async function setStatus(org: string, id: string, from: string | null, to: string, reason: string, userId?: string): Promise<void> {
  await getPool().query(
    `INSERT INTO einvoice_submission_status_log (status_log_id, org_id, einvoice_submission_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [randomUUID(), org, id, from, to, reason, userId || null],
  );
  if (from !== null) await getPool().query(`UPDATE einvoice_submissions SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3057, note: 'Simulation. NamRA has published no e-invoicing specification; the rules are the sandbox\'s own.' };
  }

  /**
   * Tax invoice, tax credit note or tax debit note. The particulars and rules come from the Value-Added Tax Act 10 of 2000, section 21 and 22 with
   * Schedule VI (config rows einvoice_rule and einvoice_document_kind carry the citations); the electronic form rests on the Electronic
   * Transactions Act 4 of 2019 (see electronic_transaction_basis).
   */
  @Post('submissions')
  async submit(@Body() body: Record<string, string | number | boolean | undefined>, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    const s = (k: string) => (typeof body?.[k] === 'string' ? (body[k] as string).trim() : '');
    const kind = s('document_kind_code') || 'TAX_INVOICE';
    const kinds = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'einvoice_document_kind' AND active = true`)).rows.map((r) => r.code as string);
    if (!kinds.includes(kind)) return { error: 'invalid_document_kind_code' };
    const net = amountOf(body?.net_amount);
    const vat = amountOf(body?.vat_amount);
    const total = amountOf(body?.total_amount);
    if (!body?.supplier_taxpayer_id || !s('buyer_name') || !s('invoice_number') || !s('issued_at') || net === null || vat === null || total === null) {
      return { error: 'supplier_buyer_number_date_and_amounts_required' };
    }
    const issued = new Date(s('issued_at'));
    if (Number.isNaN(issued.getTime())) return { error: 'invalid_issue_date' };
    const currency = (s('currency_code') || 'NAD').toUpperCase();
    const policy = async (code: string) => (await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'einvoice_policy' AND code = $1 AND active = true`, [code])).rows[0]?.v;
    const cashLimit = String(await policy('CASH_SALE_EXEMPTION_AMOUNT_NAD'));
    if (kind === 'TAX_INVOICE' && body.cash_sale === true && compare(total, cashLimit) <= 0) return { error: 'tax_invoice_not_required', detail: `Cash consideration of ${cashLimit} or less (VAT Act section 21(2))` };

    const rules = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'einvoice_rule' AND active = true ORDER BY sort_order`)).rows.map((r) => r.code as string);
    const rate = String((await getPool().query(`SELECT metadata->'value' AS v FROM type_definition WHERE domain = 'tax_policy' AND code = 'VAT_STANDARD_RATE' AND active = true`)).rows[0]?.v ?? 15);
    const supplier = await serviceFetch(`${UPSTREAM_TAX}/taxpayers/${body.supplier_taxpayer_id}`, { headers: { 'x-org-id': org } }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as { status?: string; legal_name?: string; taxpayer_ref?: string } | null;
    const supplierName = s('supplier_name') || supplier?.legal_name || '';
    const supplierVat = s('supplier_vat_registration_number') || supplier?.taxpayer_ref || '';
    const original = s('original_submission_id')
      ? (await getPool().query(`SELECT id, supplier_taxpayer_id, vat_amount, status FROM einvoice_submissions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [s('original_submission_id'), org])).rows[0]
      : undefined;
    const isNote = kind !== 'TAX_INVOICE';
    const sameDoc = isNote
      ? await getPool().query(`SELECT 1 FROM einvoice_submissions WHERE org_id = $1 AND original_submission_id = $2 AND document_kind_code = $3 AND status <> 'REJECTED' AND deleted_at IS NULL`, [org, s('original_submission_id') || null, kind])
      : await getPool().query(`SELECT 1 FROM einvoice_submissions WHERE org_id = $1 AND supplier_taxpayer_id = $2 AND invoice_number = $3 AND deleted_at IS NULL`, [org, body.supplier_taxpayer_id, s('invoice_number')]);
    const need = (ok: boolean, detail: string) => ({ passed: ok, detail });
    const checks: Record<string, { passed: boolean; detail: string }> = {
      SUPPLIER_REGISTERED: need(supplier?.status === 'REGISTERED', supplier?.status ? `supplier status ${supplier.status}` : 'supplier not found'),
      SUPPLIER_PARTICULARS_PRESENT: need(Boolean(supplierName && s('supplier_address') && supplierVat), 'name, address and VAT registration number of the supplier'),
      RECIPIENT_PARTICULARS_PRESENT: need(Boolean(s('buyer_name') && s('buyer_address')), 'name and address of the recipient'),
      SERIAL_NUMBER_AND_DATE_PRESENT: need(true, `${s('invoice_number')} issued ${issued.toISOString()}`),
      DESCRIPTION_AND_QUANTITY_PRESENT: need(isNote || Boolean(s('description') && Number(body.quantity) > 0), isNote ? 'not required on a note' : 'description and quantity'),
      AMOUNTS_STATED: need(compare(total, add(net, vat)) === 0, `consideration ${net}, tax ${vat}, including tax ${total}`),
      VAT_ARITHMETIC_CORRECT: need(compare(vat, mulPercent(net, rate)) === 0 && compare(total, add(net, vat)) === 0, `expected tax ${mulPercent(net, rate)} and total ${add(net, vat)}`),
      INVOICE_NUMBER_UNIQUE: need(!isNote ? sameDoc.rowCount === 0 : true, sameDoc.rowCount && !isNote ? 'invoice number already used by this supplier' : 'unique'),
      ONE_DOCUMENT_PER_SUPPLY: need(sameDoc.rowCount === 0, sameDoc.rowCount ? (isNote ? 'a note of this kind already exists for the invoice' : 'a tax invoice already exists for the supply') : 'one document'),
      NOTE_IDENTIFIES_ORIGINAL_SUPPLY: need(!isNote || Boolean(original && original.supplier_taxpayer_id === body.supplier_taxpayer_id && original.status === 'REPORTED'), isNote ? (original ? `original ${original.id}` : 'original tax invoice not found') : 'not a note'),
      NOTE_STATES_DIFFERENCE_AND_REASON: need(!isNote || (Boolean(s('explanation')) && (kind !== 'TAX_CREDIT_NOTE' || !original || compare(vat, original.vat_amount) <= 0)), isNote ? 'difference, tax on it and a brief explanation; a credit cannot exceed the tax charged' : 'not a note'),
      CURRENCY_CODE_VALID: need(/^[A-Z]{3}$/.test(currency), currency),
      ISSUE_DATE_NOT_FUTURE: need(issued.getTime() <= Date.now() + 60_000, issued.toISOString()),
    };
    const failed = rules.filter((r) => checks[r] && !checks[r].passed);
    if (failed.includes('INVOICE_NUMBER_UNIQUE')) return { error: 'invoice_number_exists', invoice_number: s('invoice_number') };

    // Records are kept at least N years after the end of the tax period (VAT Act s48(5); ETA s24). Standard two-month period assumed.
    // shortcut: farming and six-month tax periods end later, upgrade when the taxpayer's tax period is on the account.
    const years = Number(await policy('RECORD_RETENTION_YEARS')) || 5;
    const retainUntil = new Date(Date.UTC(issued.getUTCFullYear() + years, issued.getUTCMonth() + 2, 0)).toISOString().slice(0, 10);
    const id = randomUUID();
    const hash = createHash('sha256').update(JSON.stringify({ k: kind, s: body.supplier_taxpayer_id, n: s('invoice_number'), i: issued.toISOString(), net, vat, total, c: currency, o: s('original_submission_id') })).digest('hex');
    await getPool().query(
      `INSERT INTO einvoice_submissions (id, org_id, supplier_taxpayer_id, buyer_name, buyer_taxpayer_ref, invoice_number, issued_at, net_amount, vat_amount, total_amount, currency_code, content_sha256, status,
         document_kind_code, supplier_name, supplier_address, supplier_vat_registration_number, buyer_address, description, quantity, original_submission_id, explanation, cash_sale, retain_until)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'SUBMITTED',$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
      [id, org, body.supplier_taxpayer_id, s('buyer_name'), s('buyer_taxpayer_ref') || null, s('invoice_number'), issued.toISOString(), net, vat, total, currency, hash,
        kind, supplierName || null, s('supplier_address') || null, supplierVat || null, s('buyer_address') || null, s('description') || null, body.quantity ?? null, original?.id ?? null, s('explanation') || null, body.cash_sale === true, retainUntil],
    );
    await setStatus(org, id, null, 'SUBMITTED', 'submitted', userId);
    for (const code of rules) {
      const c = checks[code];
      if (!c) continue;
      await getPool().query(`INSERT INTO einvoice_validation_events (id, org_id, einvoice_submission_id, rule_code, passed, detail) VALUES ($1,$2,$3,$4,$5,$6)`, [randomUUID(), org, id, code, c.passed, c.detail]);
    }
    if (failed.length) {
      await setStatus(org, id, 'SUBMITTED', 'REJECTED', `failed: ${failed.join(',')}`, userId);
      return { id, status: 'REJECTED', failed_rules: failed, checks };
    }
    await setStatus(org, id, 'SUBMITTED', 'VALIDATED', 'all_rules_passed', userId);
    // Planned model (unconfirmed, see einvoice_policy MANDATE_STATUS): a validated document is reported at once.
    if ((await allowedNext(getPool(), 'einvoice_status', 'VALIDATED')).includes('REPORTED')) {
      await getPool().query(`UPDATE einvoice_submissions SET reported_at = now() WHERE id = $1 AND org_id = $2`, [id, org]);
      await setStatus(org, id, 'VALIDATED', 'REPORTED', 'reported_in_real_time', userId);
    }
    await recordAuditEvent({ orgId: org, eventType: 'EINVOICE_REPORTED', resourceType: 'einvoice_submission', resourceId: id, payload: { document_kind_code: kind, vat_amount: vat, total_amount: total } });
    return { id, status: 'REPORTED', document_kind_code: kind, content_sha256: hash, vat_amount: vat, total_amount: total, retain_until: retainUntil };
  }

  @Get('submissions')
  async list(@Headers('x-org-id') orgId?: string, @Query('status') status?: string) {
    const org = orgOf(orgId);
    const { rows } = status
      ? await getPool().query(`SELECT id, supplier_taxpayer_id, buyer_name, invoice_number, issued_at, net_amount, vat_amount, total_amount, currency_code, status, reported_at FROM einvoice_submissions WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL ORDER BY created_at DESC`, [org, status])
      : await getPool().query(`SELECT id, supplier_taxpayer_id, buyer_name, invoice_number, issued_at, net_amount, vat_amount, total_amount, currency_code, status, reported_at FROM einvoice_submissions WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { submissions: rows };
  }

  @Get('submissions/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const s = (await getPool().query(`SELECT * FROM einvoice_submissions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
    if (!s) return { error: 'submission_not_found' };
    const events = await getPool().query(`SELECT rule_code, passed, detail, created_at FROM einvoice_validation_events WHERE einvoice_submission_id = $1 AND org_id = $2 ORDER BY created_at`, [id, org]);
    return { ...s, validation: events.rows };
  }

  /** Output tax a supplier reported in real time over a period, for the value added tax return. */
  @Get('vat-summary')
  async summary(@Headers('x-org-id') orgId?: string, @Query('supplier_taxpayer_id') supplier?: string, @Query('from') from?: string, @Query('to') to?: string) {
    if (!supplier) return { error: 'supplier_taxpayer_id_required' };
    const { rows } = await getPool().query(
      `SELECT document_kind_code, net_amount, vat_amount FROM einvoice_submissions WHERE org_id = $1 AND supplier_taxpayer_id = $2 AND status = 'REPORTED' AND deleted_at IS NULL
         AND ($3::date IS NULL OR issued_at::date >= $3::date) AND ($4::date IS NULL OR issued_at::date <= $4::date)`,
      [orgOf(orgId), supplier, from || null, to || null],
    );
    const by = (k: string, f: 'net_amount' | 'vat_amount') => sum(rows.filter((r) => r.document_kind_code === k).map((r) => r[f]));
    // A tax credit note reduces output tax and a tax debit note adds to it (VAT Act section 22).
    const net = (f: 'net_amount' | 'vat_amount') => sub(add(by('TAX_INVOICE', f), by('TAX_DEBIT_NOTE', f)), by('TAX_CREDIT_NOTE', f));
    return { supplier_taxpayer_id: supplier, documents: rows.length, net_amount: net('net_amount'), output_vat_amount: net('vat_amount'), note: 'Synthetic documents reported in the sandbox.' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: 'e-invoicing-service', port: 3057, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
