import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { evaluateMicrolending, type MicrolendingRules, type ProductTerms } from './microlending';

const RULES: MicrolendingRules = {
  loan_amount_max: 100000,
  term_max_months: 60,
  five_month_days: 152,
  finance_charge_cap_5m: 0.3,
  term_over_5m_prime_multiple: 2,
  penalty_interest_monthly_max: 0.05,
  penalty_interest_max_months: 3,
  no_fee_without_transaction: true,
  early_settlement_pro_rata: true,
  cooling_off_business_days_min: 3,
  bureau_notice_business_days: 28,
  citations: {},
};

const COMPLIANT: ProductTerms = {
  principal: 1000,
  term_days: 150,
  finance_charges: { interest: 250, fees: 50, other: 0 },
  penalty: { monthly_rate: 0.05, max_months: 1 },
  fee_when_no_transaction: false,
  early_settlement_method: 'PRO_RATA',
  cooling_off_business_days: 7,
  bureau_notice_business_days: 28,
};

const outcome = (terms: ProductTerms, rule: string) =>
  evaluateMicrolending(terms, RULES).results.find((r) => r.rule === rule)?.outcome;

describe('microlending conduct checks', () => {
  it('passes a compliant product (30% exactly within five months)', () => {
    const r = evaluateMicrolending(COMPLIANT, RULES);
    expect(r.decision).toBe('ALLOW');
    expect(outcome(COMPLIANT, 'FINANCE_CHARGE_CAP')).toBe('PASS');
  });

  it('fails GN 571 at 30.01% within five months', () => {
    expect(outcome({ ...COMPLIANT, finance_charges: { interest: 250, fees: 50.1, other: 0 } }, 'FINANCE_CHARGE_CAP')).toBe('FAIL');
  });

  it('counts every fee toward the finance charge cap', () => {
    expect(outcome({ ...COMPLIANT, finance_charges: { interest: 100, fees: 199, other: 2 } }, 'FINANCE_CHARGE_CAP')).toBe('FAIL');
  });

  it('uses the prime-rate test beyond five months and needs a prime rate', () => {
    const long = { ...COMPLIANT, term_days: 365, finance_charges: { interest: 200, fees: 0, other: 0 } };
    expect(outcome(long, 'FINANCE_CHARGE_CAP')).toBe('NOT_EVALUATED');
    expect(outcome({ ...long, prime_rate: 0.1125 }, 'FINANCE_CHARGE_CAP')).toBe('PASS');
    expect(outcome({ ...long, finance_charges: { interest: 300, fees: 0, other: 0 }, prime_rate: 0.1125 }, 'FINANCE_CHARGE_CAP')).toBe('FAIL');
  });

  it('fails GN 263 for penalty interest over 3 months', () => {
    expect(outcome({ ...COMPLIANT, penalty: { monthly_rate: 0.05, max_months: 4 } }, 'PENALTY_INTEREST')).toBe('FAIL');
  });

  it('fails GN 263 for more than 5% per month', () => {
    expect(outcome({ ...COMPLIANT, penalty: { monthly_rate: 0.06, max_months: 1 } }, 'PENALTY_INTEREST')).toBe('FAIL');
  });

  it('fails s25(1) when a fee is charged without a concluded loan', () => {
    const r = evaluateMicrolending({ ...COMPLIANT, fee_when_no_transaction: true }, RULES);
    expect(r.decision).toBe('DENY');
    expect(outcome({ ...COMPLIANT, fee_when_no_transaction: true }, 'NO_FEE_WITHOUT_TRANSACTION')).toBe('FAIL');
  });

  it('fails s25(2) without pro-rata early settlement', () => {
    expect(outcome({ ...COMPLIANT, early_settlement_method: 'FULL_CHARGES' }, 'EARLY_SETTLEMENT')).toBe('FAIL');
  });

  it('fails s26 and s24(9) below the business-day minimums', () => {
    expect(outcome({ ...COMPLIANT, cooling_off_business_days: 2 }, 'COOLING_OFF')).toBe('FAIL');
    expect(outcome({ ...COMPLIANT, bureau_notice_business_days: 20 }, 'BUREAU_NOTICE')).toBe('FAIL');
  });

  it('marks loans above N$100,000 as outside the microlending definition', () => {
    expect(outcome({ ...COMPLIANT, principal: 150000, finance_charges: { interest: 1, fees: 0, other: 0 } }, 'LOAN_AMOUNT')).toBe('NOT_APPLICABLE');
  });

  it('returns REVIEW when inputs are missing', () => {
    expect(evaluateMicrolending({ principal: 1000, term_days: 30, finance_charges: { interest: 10, fees: 0, other: 0 } }, RULES).decision).toBe('REVIEW');
  });

  it('refuses a missing or non-numeric finance charge instead of assuming 0', () => {
    const { finance_charges: _omit, ...noCharges } = COMPLIANT;
    expect(() => evaluateMicrolending(noCharges, RULES)).toThrow(BadRequestException);
    expect(() => evaluateMicrolending({ ...COMPLIANT, finance_charges: { interest: 250, fees: 50 } }, RULES)).toThrow(/other is required/);
    expect(() => evaluateMicrolending({ ...COMPLIANT, finance_charges: { interest: 250, fees: 'abc' as unknown as number, other: 0 } }, RULES)).toThrow(/fees must be/);
    expect(() => evaluateMicrolending({ ...COMPLIANT, finance_charges: { interest: -1, fees: 0, other: 0 } }, RULES)).toThrow(/non-negative/);
  });
});
