import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Headers, Module, Param } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { add, compare, fromMinor, mulPercent, toMinor } from '@buffrsandbox/money';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import {
  createTenantMiddleware,
  isTenantError,
  resolveTenantContext,
} from '@buffrsandbox/auth';

/**
 * Regulatory economics monitor — B9 / masterclass §79.
 * Owns economics_*. Fee catalogue seeded from PSD-10 (Gazette No. 8816, 24 Dec 2025).
 * Never auto-licence. Alerts are HITL / Observation evidence only.
 */
import { capitalRequired, checkWalletLimits, type CapitalRule, type WalletLimit } from './limits';
import { brokerLevy, dueDates, fromCents, levySchedule, paymentReference, provisionalShortfallInterest, toCents, type LevyRule } from './levy';

const SERVICE_NAME = 'economics-service';
const PORT = Number(process.env.PORT) || 3038;

type FeeStandard = {
  id: string;
  service_code: string;
  display_name: string;
  rule_code: string;
  fee_min: string | null;
  fee_max: string | null;
  fee_pct: string | null;
  band_amount_min: string | null;
  band_amount_max: string | null;
  currency_code: string;
  notes: string | null;
};


async function resolveOrg(
  auth?: string,
  orgHdr?: string,
): Promise<{ orgId: string } | { error: string; detail?: string }> {
  const ctx = await resolveTenantContext({
    authorization: auth,
    orgIdHeader: orgHdr,
  });
  if (isTenantError(ctx)) return ctx;
  return { orgId: ctx.orgId };
}

function evaluateFee(
  standard: FeeStandard,
  observedFee: number,
  amountContext: number | null,
): { conformant: boolean; detail: string } {
  const rule = standard.rule_code;
  if (rule === 'FREE') {
    const ok = observedFee <= 0.0001;
    return {
      conformant: ok,
      detail: ok
        ? 'fee_must_be_free'
        : `expected_free_observed_${observedFee}`,
    };
  }
  if (rule === 'FIXED_MAX' || rule === 'BAND_MAX') {
    const max = standard.fee_max != null ? Number(standard.fee_max) : null;
    const min = standard.fee_min != null ? Number(standard.fee_min) : null;
    if (max != null && observedFee > max + 0.0001) {
      return {
        conformant: false,
        detail: `fee_above_cap_max_${max}_observed_${observedFee}`,
      };
    }
    if (min != null && observedFee + 0.0001 < min && rule === 'BAND_MAX' && standard.service_code === 'CNP_DECLINED') {
      // declined e-commerce: band is fee range N$5–10 when charged; $0 is also free path
      if (observedFee > 0.0001) {
        return {
          conformant: false,
          detail: `fee_below_band_min_${min}_observed_${observedFee}`,
        };
      }
    }
    return { conformant: true, detail: 'within_fixed_or_band_max' };
  }
  if (rule === 'PCT_BAND') {
    const pct = standard.fee_pct != null ? Number(standard.fee_pct) : null;
    const feeMin = standard.fee_min != null ? Number(standard.fee_min) : 0;
    const feeMax = standard.fee_max != null ? Number(standard.fee_max) : null;
    if (amountContext != null && pct != null) {
      let expected = mulPercent(fromMinor(toMinor(amountContext)), String(pct));
      const floor = fromMinor(toMinor(feeMin));
      if (compare(expected, floor) < 0) expected = floor;
      if (feeMax != null && compare(expected, fromMinor(toMinor(feeMax))) > 0) expected = fromMinor(toMinor(feeMax));
      if (compare(fromMinor(toMinor(observedFee)), add(expected, '0.05')) > 0) {
        return {
          conformant: false,
          detail: `fee_above_pct_envelope_expected_${expected}_observed_${observedFee}`,
        };
      }
    } else if (feeMax != null && observedFee > feeMax + 0.0001) {
      return {
        conformant: false,
        detail: `fee_above_pct_monthly_max_${feeMax}`,
      };
    }
    return { conformant: true, detail: 'within_pct_band' };
  }
  if (rule === 'CAN_BE_CHARGED') {
    return {
      conformant: true,
      detail: 'can_be_charged_if_substantiated_monitor_only',
    };
  }
  return { conformant: true, detail: 'unknown_rule_passthrough' };
}

function pickStandard(
  rows: FeeStandard[],
  serviceCode: string,
  amount: number | null,
): FeeStandard | null {
  const candidates = rows.filter((r) => r.service_code === serviceCode);
  if (candidates.length === 0) return null;
  if (amount == null) return candidates[0];
  const banded = candidates.find((r) => {
    const lo = r.band_amount_min != null ? Number(r.band_amount_min) : null;
    const hi = r.band_amount_max != null ? Number(r.band_amount_max) : null;
    if (lo == null && hi == null) return false;
    if (lo != null && amount < lo) return false;
    if (hi != null && amount > hi) return false;
    return true;
  });
  return banded || candidates.find((r) => r.rule_code === 'FREE') || candidates[0];
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      role: 'REGULATORY_ECONOMICS_MONITOR',
      sources: ['PSD10_GG8816', 'NOTICE_2025'],
      note: 'Sandbox fee-cap / capital / licence-window monitor — not a BoN filing; never auto-licence',
    };
  }

  @Get('standards')
  async listStandards(
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, source_code, service_code, display_name, rule_code, currency_code,
              amount_min, amount_max, fee_min, fee_max, fee_pct,
              band_amount_min, band_amount_max, notes, metadata, created_at
       FROM economics_fee_standards
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY service_code, band_amount_min NULLS FIRST`,
      [org.orgId],
    );
    return {
      org_id: org.orgId,
      standards: rows,
      citation: 'Government Gazette No. 8816 (24 Dec 2025) / PSD-10; Notice 2025 stubs marked Synthetic',
    };
  }

  /** NAMFISA levies (Government Notice 265 of 2017) from configuration: rate, base and due rule per institution type, and the interest policy. */
  @Get('levies')
  async listLevies(@Headers('authorization') auth?: string, @Headers('x-org-id') orgHdr?: string) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT domain, code, label, metadata FROM type_definition WHERE domain IN ('namfisa_levy','namfisa_levy_policy') AND active = true ORDER BY domain, sort_order`,
    );
    return {
      levies: rows.filter((r) => r.domain === 'namfisa_levy').map((r) => ({ code: r.code, label: r.label, ...r.metadata })),
      policy: Object.fromEntries(rows.filter((r) => r.domain === 'namfisa_levy_policy').map((r) => [r.code, r.metadata.value])),
    };
  }

  /** Advisory calculation of the levy payments, due dates and interest. Nothing is filed or paid; the figures are for the institution to check against its own return. */
  @Post('levy-calculations')
  async calculateLevy(
    @Body()
    body: {
      levy_code?: string;
      financial_year_start?: string;
      financial_year?: string;
      licence_number?: string;
      first_half_base?: string;
      year_base?: string;
      audited_base?: string;
      month_end_values?: string[];
      first_paid?: string;
      second_paid?: string;
      broker_premiums?: string;
      public_holidays?: string[];
      final_paid_date?: string;
    },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT domain, code, metadata FROM type_definition WHERE domain IN ('namfisa_levy','namfisa_levy_policy') AND active = true`,
    );
    const row = rows.find((r) => r.domain === 'namfisa_levy' && r.code === body.levy_code);
    if (!row) return { error: 'unknown_levy_code' };
    const policy = Object.fromEntries(rows.filter((r) => r.domain === 'namfisa_levy_policy').map((r) => [r.code, r.metadata.value]));
    const rule = row.metadata as LevyRule;
    try {
      const out: Record<string, unknown> = { levy_code: row.code, source: row.metadata.source, vat: policy.VAT_EXEMPT ? 'exempt' : 'applies' };
      out.payments = levySchedule(rule, {
        firstHalfBase: body.first_half_base, yearBase: body.year_base, auditedBase: body.audited_base,
        monthEndValues: body.month_end_values, firstPaid: body.first_paid, secondPaid: body.second_paid,
      });
      if (rule.kind === 'PERCENT_OF_BASE' && rule.broker_rate_percent && body.broker_premiums) out.broker = brokerLevy(rule, body.broker_premiums);
      if (body.financial_year_start && (rule.kind === 'PERCENT_OF_BASE' || rule.kind === 'MONTHLY_AVERAGE')) {
        const due = dueDates(body.financial_year_start, body.public_holidays ?? []);
        out.due_dates = due;
        if (body.licence_number && body.financial_year) {
          out.references = { first: paymentReference(body.licence_number, body.financial_year, '1'), second: paymentReference(body.licence_number, body.financial_year, '2'), final: paymentReference(body.licence_number, body.financial_year, 'F') };
        }
        if (body.final_paid_date) {
          const p = out.payments as { total_levy: string };
          out.shortfall_interest = provisionalShortfallInterest(
            p.total_levy,
            fromCents(toCents(body.first_paid ?? (out.payments as { first_provisional: string }).first_provisional) + toCents(body.second_paid ?? (out.payments as { second_provisional: string }).second_provisional)),
            String(policy.PROVISIONAL_SUFFICIENCY_PERCENT), String(policy.OVERDUE_INTEREST_PERCENT_PER_YEAR), due.second, body.final_paid_date,
          );
        }
      }
      if (rule.kind === 'FLAT_ANNUAL') out.due_month_day = rule.due_month_day;
      return out;
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  @Post('observations')
  async recordObservation(
    @Body()
    body: {
      service_code: string;
      observed_fee: number;
      amount_context?: number;
      currency_code?: string;
      quote_id?: string;
      payment_order_id?: string;
      institution_code?: string;
      raise_alert?: boolean;
    },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    if (!body.service_code || body.observed_fee == null || !Number.isFinite(Number(body.observed_fee))) {
      return { error: 'service_code_and_observed_fee_required' };
    }
    const fee = Number(body.observed_fee);
    const amount = body.amount_context != null ? Number(body.amount_context) : null;
    const pool = getPool();
    const stdRes = await pool.query(
      `SELECT id, service_code, display_name, rule_code, fee_min, fee_max, fee_pct,
              band_amount_min, band_amount_max, currency_code, notes
       FROM economics_fee_standards
       WHERE org_id = $1 AND deleted_at IS NULL`,
      [org.orgId],
    );
    const standard = pickStandard(stdRes.rows as FeeStandard[], body.service_code, amount);
    if (!standard) {
      return { error: 'no_standard_for_service', service_code: body.service_code };
    }
    const verdict = evaluateFee(standard, fee, amount);
    const id = randomUUID();
    await pool.query(
      `INSERT INTO economics_fee_observations
         (id, org_id, service_code, observed_fee, currency_code, amount_context,
          quote_id, payment_order_id, institution_code, conformant, breach_detail, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        id,
        org.orgId,
        body.service_code,
        fee.toFixed(2),
        body.currency_code || 'NAD',
        amount != null ? amount.toFixed(2) : null,
        body.quote_id || null,
        body.payment_order_id || null,
        body.institution_code || null,
        verdict.conformant,
        verdict.conformant ? null : verdict.detail,
        JSON.stringify({
          standard_id: standard.id,
          rule_code: standard.rule_code,
          display_name: standard.display_name,
          evaluate_detail: verdict.detail,
        }),
      ],
    );

    let alert_id: string | null = null;
    if (!verdict.conformant && body.raise_alert !== false) {
      alert_id = randomUUID();
      await pool.query(
        `INSERT INTO economics_alerts
           (id, org_id, alert_kind_code, severity_code, subject_ref, message, observation_id, metadata)
         VALUES ($1,$2,'FEE_CAP_BREACH','P1',$3,$4,$5,$6)`,
        [
          alert_id,
          org.orgId,
          body.quote_id || body.payment_order_id || body.service_code,
          `PSD-10 drift: ${standard.display_name} — ${verdict.detail}`,
          id,
          JSON.stringify({ service_code: body.service_code, observed_fee: fee }),
        ],
      );
    }

    return {
      id,
      conformant: verdict.conformant,
      detail: verdict.detail,
      standard_id: standard.id,
      rule_code: standard.rule_code,
      alert_id,
      note: 'Observation only — never auto-licence',
    };
  }

  @Post('fee-checks')
  async feeCheck(
    @Body()
    body: {
      service_code: string;
      observed_fee: number;
      amount_context?: number;
      currency_code?: string;
      quote_id?: string;
      persist?: boolean;
    },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    // Soft path for PIS: persist by default so quote evidence lands in economics_*
    const persist = body.persist !== false;
    if (persist) {
      return this.recordObservation(
        { ...body, raise_alert: true },
        auth,
        orgHdr,
      );
    }
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, service_code, display_name, rule_code, fee_min, fee_max, fee_pct,
              band_amount_min, band_amount_max, currency_code, notes
       FROM economics_fee_standards
       WHERE org_id = $1 AND deleted_at IS NULL`,
      [org.orgId],
    );
    const amount = body.amount_context != null ? Number(body.amount_context) : null;
    const standard = pickStandard(rows as FeeStandard[], body.service_code, amount);
    if (!standard) return { error: 'no_standard_for_service', service_code: body.service_code };
    const verdict = evaluateFee(standard, Number(body.observed_fee), amount);
    return {
      conformant: verdict.conformant,
      detail: verdict.detail,
      standard_id: standard.id,
      rule_code: standard.rule_code,
      persisted: false,
    };
  }

  @Get('observations')
  async listObservations(
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, service_code, observed_fee, currency_code, amount_context, conformant,
              breach_detail, quote_id, created_at
       FROM economics_fee_observations
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 100`,
      [org.orgId],
    );
    return { org_id: org.orgId, observations: rows };
  }

  @Get('alerts')
  async listAlerts(
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, alert_kind_code, severity_code, subject_ref, message, observation_id, created_at
       FROM economics_alerts
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 100`,
      [org.orgId],
    );
    return { org_id: org.orgId, alerts: rows };
  }

  @Post('conformance-runs')
  async createConformanceRun(
    @Body() body: { period_label?: string; summary?: string },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const pool = getPool();
    const counts = await pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE conformant = false)::int AS breaches
       FROM economics_fee_observations
       WHERE org_id = $1 AND deleted_at IS NULL
         AND created_at > now() - interval '30 days'`,
      [org.orgId],
    );
    const total = counts.rows[0]?.total || 0;
    const breaches = counts.rows[0]?.breaches || 0;
    const status = breaches > 0 ? 'DRIFT' : 'CONFORMANT';
    const id = randomUUID();
    await pool.query(
      `INSERT INTO economics_conformance_runs
         (id, org_id, status, period_label, observations_count, breaches_count, summary)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        id,
        org.orgId,
        status,
        body.period_label || new Date().toISOString().slice(0, 7),
        total,
        breaches,
        body.summary || `30d window: ${breaches} breach(es) of ${total} observation(s)`,
      ],
    );
    await pool.query(
      `INSERT INTO economics_conformance_run_status_log
         (status_log_id, org_id, run_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,$4,'run_opened')`,
      [randomUUID(), org.orgId, id, status],
    );
    return {
      id,
      status,
      observations_count: total,
      breaches_count: breaches,
      note: 'HITL evidence — never auto-licence',
    };
  }

  @Get('conformance-runs')
  async listRuns(
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, status, period_label, observations_count, breaches_count, summary, created_at, closed_at
       FROM economics_conformance_runs
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 50`,
      [org.orgId],
    );
    return { org_id: org.orgId, runs: rows };
  }

  @Post('capital-snapshots')
  async capitalSnapshot(
    @Body()
    body: {
      capital_held: number;
      capital_required?: number;
      /** A category from psp_capital_requirement; with a stage it replaces capital_required. */
      psp_category?: string;
      stage?: 'INITIAL' | 'ONGOING';
      monthly_liabilities?: number[];
      currency_code?: string;
      notes?: string;
    },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    let requiredInput = body.capital_required;
    if (body.psp_category) {
      const r = await getPool().query(`SELECT metadata FROM type_definition WHERE domain = 'psp_capital_requirement' AND code = $1 AND active = true`, [body.psp_category]);
      if (r.rows.length === 0) return { error: 'unknown_psp_category' };
      try {
        const req = capitalRequired(r.rows[0].metadata as CapitalRule, body.stage ?? 'INITIAL', body.monthly_liabilities);
        if (req == null) return { error: 'no_ongoing_capital_requirement_for_this_category' };
        requiredInput = req;
      } catch (e) {
        return { error: (e as Error).message };
      }
    }
    const held = Number(body.capital_held);
    const required = Number(requiredInput);
    if (!Number.isFinite(held) || !Number.isFinite(required) || required <= 0) {
      return { error: 'capital_held_and_positive_required' };
    }
    const ratio = held / required;
    const within = ratio >= 1;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO economics_capital_snapshots
         (id, org_id, capital_held, capital_required, currency_code, ratio, within_threshold, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        org.orgId,
        held.toFixed(2),
        required.toFixed(2),
        body.currency_code || 'NAD',
        ratio.toFixed(6),
        within,
        body.notes || null,
      ],
    );
    let alert_id: string | null = null;
    if (!within) {
      alert_id = randomUUID();
      await getPool().query(
        `INSERT INTO economics_alerts
           (id, org_id, alert_kind_code, severity_code, subject_ref, message, metadata)
         VALUES ($1,$2,'CAPITAL_THRESHOLD','P1',$3,$4,$5)`,
        [
          alert_id,
          org.orgId,
          id,
          `Capital ratio ${ratio.toFixed(3)} below required threshold`,
          JSON.stringify({ capital_held: held, capital_required: required }),
        ],
      );
    }
    return { id, ratio, within_threshold: within, alert_id };
  }

  @Get('licence-obligations')
  async listObligations(
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, obligation_code, display_name, fee_amount, currency_code, due_at, status, metadata, created_at
       FROM economics_licence_obligations
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY due_at NULLS LAST`,
      [org.orgId],
    );
    return {
      org_id: org.orgId,
      obligations: rows,
      note: 'Tracks due windows only — Buffr never auto-licences',
    };
  }

  @Post('licence-obligations/:id/alert-if-due')
  async alertIfDue(
    @Param('id') id: string,
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT id, obligation_code, display_name, due_at, status
       FROM economics_licence_obligations
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org.orgId],
    );
    if (rows.length === 0) return { error: 'obligation_not_found' };
    const o = rows[0];
    if (!o.due_at) return { alerted: false, reason: 'no_due_at' };
    const days = (new Date(o.due_at).getTime() - Date.now()) / (86400 * 1000);
    if (days > 30) return { alerted: false, days_until_due: Math.floor(days) };
    const alertId = randomUUID();
    await getPool().query(
      `INSERT INTO economics_alerts
         (id, org_id, alert_kind_code, severity_code, subject_ref, message, metadata)
       VALUES ($1,$2,'LICENCE_FEE_DUE','P2',$3,$4,$5)`,
      [
        alertId,
        org.orgId,
        o.id,
        `Licence / renewal window approaching: ${o.display_name}`,
        JSON.stringify({ days_until_due: Math.floor(days), never_auto_licence: true }),
      ],
    );
    return { alerted: true, alert_id: alertId, days_until_due: Math.floor(days) };
  }

  @Post('wallet-limit-checks')
  async walletLimitCheck(
    @Body() body: { tier_code?: string; daily_volume?: number; monthly_volume?: number; balance?: number; wallet_id?: string },
    @Headers('authorization') auth?: string,
    @Headers('x-org-id') orgHdr?: string,
  ) {
    const org = await resolveOrg(auth, orgHdr);
    if ('error' in org) return org;
    const { rows } = await getPool().query(
      `SELECT metadata FROM type_definition WHERE domain = 'emoney_wallet_limit' AND code = $1 AND active = true`,
      [body.tier_code ?? ''],
    );
    if (rows.length === 0) return { error: 'unknown_tier_code', tier_codes: ['INDIVIDUAL_LITE_KYC', 'INDIVIDUAL_FULL_KYC', 'BUSINESS_LITE_KYC', 'BUSINESS_FULL_KYC'] };
    const limit = rows[0].metadata as WalletLimit & { source: string };
    const findings = checkWalletLimits(limit, { daily: body.daily_volume, monthly: body.monthly_volume, balance: body.balance });
    let alert_id: string | null = null;
    if (findings.length) {
      alert_id = randomUUID();
      await getPool().query(
        `INSERT INTO economics_alerts (id, org_id, alert_kind_code, severity_code, subject_ref, message, metadata)
         VALUES ($1,$2,'WALLET_LIMIT_DRIFT','P2',$3,$4,$5)`,
        [alert_id, org.orgId, body.wallet_id || body.tier_code, `Wallet exceeds ${findings.map((f) => `${f.limit} cap ${f.cap}`).join(', ')}`, JSON.stringify({ tier_code: body.tier_code, findings, source: limit.source })],
      );
    }
    return { conformant: findings.length === 0, findings, alert_id, source: limit.source };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('economics-service');

async function bootstrap() {
  enforceBootGuard('economics-service');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  hardenService(app, 'economics-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
