/**
 * Microlending conduct checks (RegTech, advisory). Pure functions: thresholds come from the
 * policy_definitions row `namfisa.microlending.conduct` (0079), never from constants here.
 *
 * Sources (read in full for this build):
 *  - Microlending Act, 2018 (Act 7 of 2018): s1 definitions, s24(9), s25(1), s25(2), s26
 *  - General Notice 571 of 2018 (Registrar, Usury Act s2C): maximum finance charges
 *  - Government Notice 263 of 2018 (Minister, s36(1)(e)): maximum penalty interest
 * "day" in the Act means a business day (s1), so notice and cooling-off periods are business days.
 */

import { BadRequestException } from '@nestjs/common';
import { sum, toMinor } from '@buffrsandbox/money';

export type MicrolendingRules = {
  loan_amount_max: number;
  term_max_months: number;
  five_month_days: number;
  finance_charge_cap_5m: number;
  term_over_5m_prime_multiple: number;
  penalty_interest_monthly_max: number;
  penalty_interest_max_months: number;
  no_fee_without_transaction: boolean;
  early_settlement_pro_rata: boolean;
  cooling_off_business_days_min: number;
  bureau_notice_business_days: number;
  citations: Record<string, string>;
};

export type ProductTerms = {
  principal?: number;
  term_days?: number;
  finance_charges?: { interest?: number; fees?: number; other?: number };
  penalty?: { monthly_rate?: number; max_months?: number };
  fee_when_no_transaction?: boolean;
  early_settlement_method?: string;
  cooling_off_business_days?: number;
  bureau_notice_business_days?: number;
  prime_rate?: number;
};

type RuleOutcome = 'PASS' | 'FAIL' | 'NOT_APPLICABLE' | 'NOT_EVALUATED';

export type RuleResult = {
  rule: string;
  outcome: RuleOutcome;
  citation: string;
  reason: string;
};

const EPS = 1e-9;
const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
const nad = (x: number) => `N$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const CHARGE_KEYS = ['interest', 'fees', 'other'] as const;

/** Every finance charge must be stated, even when it is zero. A missing or non-numeric charge is a 400, never an assumed 0. */
function financeChargeTotal(fc: ProductTerms['finance_charges']): number {
  const bad = (reason: string) => new BadRequestException({ error: 'finance_charges_invalid', message: reason });
  if (!fc || typeof fc !== 'object') throw bad('finance_charges is required. State interest, fees and other, using 0 where none applies.');
  const values = CHARGE_KEYS.map((k) => {
    const v: unknown = fc[k];
    if (v === undefined || v === null || v === '') throw bad(`finance_charges.${k} is required. State 0 where none applies.`);
    if (!(typeof v === 'number' || typeof v === 'string')) throw bad(`finance_charges.${k} must be a number.`);
    try {
      if (toMinor(v) < 0n) throw new Error('negative');
      return v;
    } catch {
      throw bad(`finance_charges.${k} must be a non-negative decimal amount with at most two places.`);
    }
  });
  try {
    return Number(sum(values));
  } catch {
    throw bad('finance_charges values must be decimal amounts with at most two places.');
  }
}

export function evaluateMicrolending(terms: ProductTerms, rules: MicrolendingRules): {
  results: RuleResult[];
  decision: 'ALLOW' | 'DENY' | 'REVIEW';
} {
  const c = rules.citations || {};
  const results: RuleResult[] = [];
  const principal = terms.principal;
  const termDays = terms.term_days;
  const financeTotal = financeChargeTotal(terms.finance_charges);

  // Scope: loan amount and repayment period (Act s1 "microlending transaction").
  if (!isNum(principal) || principal <= 0) {
    results.push({ rule: 'LOAN_AMOUNT', outcome: 'NOT_EVALUATED', citation: c.LOAN_AMOUNT || '', reason: 'principal is required and must be positive.' });
  } else if (principal > rules.loan_amount_max + EPS) {
    results.push({
      rule: 'LOAN_AMOUNT',
      outcome: 'NOT_APPLICABLE',
      citation: c.LOAN_AMOUNT || '',
      reason: `Loan amount ${nad(principal)} exceeds ${nad(rules.loan_amount_max)}, so this is not a microlending transaction under the Act.`,
    });
  } else {
    results.push({ rule: 'LOAN_AMOUNT', outcome: 'PASS', citation: c.LOAN_AMOUNT || '', reason: `Loan amount ${nad(principal)} is within ${nad(rules.loan_amount_max)}.` });
  }

  const termMonths = isNum(termDays) ? termDays / 30.4375 : null;
  if (termMonths == null || termMonths <= 0) {
    results.push({ rule: 'TERM', outcome: 'NOT_EVALUATED', citation: c.TERM || '', reason: 'term_days is required.' });
  } else if (termMonths > rules.term_max_months + EPS) {
    results.push({ rule: 'TERM', outcome: 'NOT_APPLICABLE', citation: c.TERM || '', reason: `Term of about ${termMonths.toFixed(1)} months exceeds ${rules.term_max_months} months, outside the microlending definition.` });
  } else {
    results.push({ rule: 'TERM', outcome: 'PASS', citation: c.TERM || '', reason: `Term of about ${termMonths.toFixed(1)} months is within ${months(rules.term_max_months)}.` });
  }

  // GN 571: 30% of principal debt in total within five months; 2x prime per year beyond.
  if (!isNum(principal) || principal <= 0 || !isNum(termDays)) {
    results.push({ rule: 'FINANCE_CHARGE_CAP', outcome: 'NOT_EVALUATED', citation: c.FINANCE_CHARGE_CAP_5M || '', reason: 'principal and term_days are required.' });
  } else if (termDays <= rules.five_month_days) {
    const ratio = financeTotal / principal;
    results.push({
      rule: 'FINANCE_CHARGE_CAP',
      outcome: ratio <= rules.finance_charge_cap_5m + EPS ? 'PASS' : 'FAIL',
      citation: c.FINANCE_CHARGE_CAP_5M || '',
      reason: `Finance charges ${nad(financeTotal)} are ${pct(ratio)} of principal. The maximum for repayment within five months is ${pct(rules.finance_charge_cap_5m)} in total. Every fee the borrower owes outside the principal counts.`,
    });
  } else if (!isNum(terms.prime_rate) || terms.prime_rate <= 0) {
    results.push({ rule: 'FINANCE_CHARGE_CAP', outcome: 'NOT_EVALUATED', citation: c.FINANCE_CHARGE_CAP_OVER_5M || '', reason: 'prime_rate (annual, e.g. 0.1125) is required for terms over five months.' });
  } else {
    const annual = (financeTotal / principal) / (termDays / 365);
    const cap = rules.term_over_5m_prime_multiple * terms.prime_rate;
    results.push({
      rule: 'FINANCE_CHARGE_CAP',
      outcome: annual <= cap + EPS ? 'PASS' : 'FAIL',
      citation: c.FINANCE_CHARGE_CAP_OVER_5M || '',
      reason: `Indicative annual finance charge rate ${pct(annual)} (flat approximation) against a maximum of ${rules.term_over_5m_prime_multiple} x prime = ${pct(cap)}. GN 571 measures the periodic rate on the balance then owing; confirm amortising products with a full schedule.`,
    });
  }

  // GN 263: penalty interest <= 5% per month on the arrear instalment, for at most 3 months.
  const pen = terms.penalty;
  if (!pen || (!isNum(pen.monthly_rate) && !isNum(pen.max_months))) {
    results.push({ rule: 'PENALTY_INTEREST', outcome: 'NOT_EVALUATED', citation: c.PENALTY_INTEREST || '', reason: 'penalty.monthly_rate and penalty.max_months are required (use 0 if none).' });
  } else {
    const rateOk = !isNum(pen.monthly_rate) || pen.monthly_rate <= rules.penalty_interest_monthly_max + EPS;
    const monthsOk = !isNum(pen.max_months) || pen.max_months <= rules.penalty_interest_max_months;
    results.push({
      rule: 'PENALTY_INTEREST',
      outcome: rateOk && monthsOk ? 'PASS' : 'FAIL',
      citation: c.PENALTY_INTEREST || '',
      reason: `Penalty ${isNum(pen.monthly_rate) ? pct(pen.monthly_rate) : 'n/a'} per month for up to ${isNum(pen.max_months) ? months(pen.max_months) : 'n/a'}. The maximum is ${pct(rules.penalty_interest_monthly_max)} per month on the arrear instalment, for at most ${months(rules.penalty_interest_max_months)}.`,
    });
  }

  // s25(1): no fee where no microlending transaction is concluded.
  if (terms.fee_when_no_transaction == null) {
    results.push({ rule: 'NO_FEE_WITHOUT_TRANSACTION', outcome: 'NOT_EVALUATED', citation: c.NO_FEE_WITHOUT_TRANSACTION || '', reason: 'fee_when_no_transaction is required.' });
  } else {
    results.push({
      rule: 'NO_FEE_WITHOUT_TRANSACTION',
      outcome: rules.no_fee_without_transaction && terms.fee_when_no_transaction ? 'FAIL' : 'PASS',
      citation: c.NO_FEE_WITHOUT_TRANSACTION || '',
      reason: terms.fee_when_no_transaction
        ? 'The product charges a fee when no loan is concluded (for example an application fee, or a membership fee in a month without credit). The Act prohibits this.'
        : 'No fee is charged when no loan is concluded.',
    });
  }

  // s25(2): early settlement without penalty; only pro-rata finance charges.
  if (!terms.early_settlement_method) {
    results.push({ rule: 'EARLY_SETTLEMENT', outcome: 'NOT_EVALUATED', citation: c.EARLY_SETTLEMENT || '', reason: 'early_settlement_method is required (PRO_RATA, FULL_CHARGES, or PENALTY).' });
  } else {
    const ok = !rules.early_settlement_pro_rata || terms.early_settlement_method === 'PRO_RATA';
    results.push({
      rule: 'EARLY_SETTLEMENT',
      outcome: ok ? 'PASS' : 'FAIL',
      citation: c.EARLY_SETTLEMENT || '',
      reason: ok
        ? 'Early settlement reduces finance charges pro rata, with no penalty.'
        : `Early settlement method ${terms.early_settlement_method}: the borrower may settle early without penalty and pay only pro-rata finance charges.`,
    });
  }

  // s26: cooling-off of at least 3 business days after signing.
  if (!isNum(terms.cooling_off_business_days)) {
    results.push({ rule: 'COOLING_OFF', outcome: 'NOT_EVALUATED', citation: c.COOLING_OFF || '', reason: 'cooling_off_business_days is required.' });
  } else {
    results.push({
      rule: 'COOLING_OFF',
      outcome: terms.cooling_off_business_days >= rules.cooling_off_business_days_min ? 'PASS' : 'FAIL',
      citation: c.COOLING_OFF || '',
      reason: `Cooling-off of ${terms.cooling_off_business_days} business days. The minimum is ${rules.cooling_off_business_days_min} business days after signing.`,
    });
  }

  // s24(9): at least 28 (business) days' notice before adverse bureau information.
  if (!isNum(terms.bureau_notice_business_days)) {
    results.push({ rule: 'BUREAU_NOTICE', outcome: 'NOT_EVALUATED', citation: c.BUREAU_NOTICE || '', reason: 'bureau_notice_business_days is required.' });
  } else {
    results.push({
      rule: 'BUREAU_NOTICE',
      outcome: terms.bureau_notice_business_days >= rules.bureau_notice_business_days ? 'PASS' : 'FAIL',
      citation: c.BUREAU_NOTICE || '',
      reason: `Notice of ${terms.bureau_notice_business_days} business days before adverse credit bureau information. The minimum is ${rules.bureau_notice_business_days} business days, because the Act counts business days (s1).`,
    });
  }

  const decision = results.some((r) => r.outcome === 'FAIL')
    ? 'DENY'
    : results.some((r) => r.outcome === 'NOT_EVALUATED')
      ? 'REVIEW'
      : 'ALLOW';
  return { results, decision };
}
