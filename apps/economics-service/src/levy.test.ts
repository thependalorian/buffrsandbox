import { describe, expect, it } from 'vitest';
import { applyRate, brokerLevy, dueDates, levySchedule, overdueInterest, paymentReference, provisionalShortfallInterest, toCents, type LevyRule } from './levy';

const micro: LevyRule = { kind: 'PERCENT_OF_BASE', rate_percent: '1.03' };
const trust: LevyRule = { kind: 'MONTHLY_AVERAGE', rate_percent: '0.042' };

describe('levy arithmetic', () => {
  it('applies a rate to cents half up, including three-decimal rates', () => {
    expect(applyRate(toCents('1000000'), '1.03')).toBe(toCents('10300'));
    expect(applyRate(toCents('10000000'), '0.008')).toBe(toCents('800'));
    expect(applyRate(5n, '50')).toBe(3n);
  });

  it('splits a microlender levy into two provisional payments and a final one (paragraph 15)', () => {
    const r = levySchedule(micro, { firstHalfBase: '400000', yearBase: '1000000', auditedBase: '1100000' });
    expect(r).toMatchObject({ first_provisional: '4120.00', second_provisional: '6180.00', final_levy: '11330.00', final_payment: '1030.00' });
  });

  it('gives a refund (negative final payment) when the audited base is lower', () => {
    const r = levySchedule(micro, { firstHalfBase: '400000', yearBase: '1000000', auditedBase: '900000' });
    expect(r.final_payment).toBe('-1030.00');
  });

  it('computes a monthly-average levy on twelve month-end values (paragraph 13)', () => {
    const v = Array(12).fill('1200000');
    const r = levySchedule(trust, { monthEndValues: v });
    expect(r.total_levy).toBe('504.00'); // twelve month-ends of 1.2m at 0.042% x 1/12 each
    expect(r.first_provisional).toBe('252.00');
    expect(() => levySchedule(trust, { monthEndValues: ['1'] })).toThrow();
  });

  it('returns the flat levies as stated (paragraphs 7, 8, 17)', () => {
    expect(levySchedule({ kind: 'FLAT_ANNUAL', flat_nad: '850000', due_month_day: '04-30' }, {}).total_levy).toBe('850000');
  });

  it('charges brokers at the broker rate but caps what the payee pays (paragraphs 3 and 4)', () => {
    const lt: Extract<LevyRule, { kind: 'PERCENT_OF_BASE' }> = { kind: 'PERCENT_OF_BASE', rate_percent: '0.41', broker_rate_percent: '0.48', payee_cap_percent: '0.41' };
    expect(brokerLevy(lt, '100000')).toEqual({ levy: '480.00', payee_ceiling: '410.00' });
  });
});

describe('due dates and interest', () => {
  it('puts provisional payments on the 25th and rolls a Sunday forward (paragraph 21)', () => {
    // financial year 1 January 2026: first due 25 July 2026 (Saturday), second 25 January 2027 (Monday), final 31 December 2027 (Friday)
    expect(dueDates('2026-01-01')).toEqual({ first: '2026-07-25', second: '2027-01-25', final: '2027-12-31' });
    // 25 October 2026 is a Sunday: a year starting 1 April 2026 has its first due 25 October
    expect(dueDates('2026-04-01').first).toBe('2026-10-26');
    expect(dueDates('2026-01-01', ['2026-07-25']).first).toBe('2026-07-27');
  });

  it('charges 20 percent a year on overdue amounts, never above the amount itself (paragraph 22)', () => {
    expect(overdueInterest(toCents('1000'), '20', '2026-01-01', '2026-01-31')).toBe(toCents('16.43'));
    expect(overdueInterest(toCents('1000'), '20', '2026-01-01', '2036-01-01')).toBe(toCents('1000'));
    expect(overdueInterest(toCents('1000'), '20', '2026-02-01', '2026-01-01')).toBe(0n);
  });

  it('charges interest only on the shortfall below 90 percent of the final levy (paragraph 21(4))', () => {
    expect(provisionalShortfallInterest('10000', '9000', '90', '20', '2027-01-25', '2027-06-25')).toEqual({ shortfall: '0.00', interest: '0.00' });
    const r = provisionalShortfallInterest('10000', '8000', '90', '20', '2027-01-25', '2027-07-25');
    expect(r.shortfall).toBe('1000.00');
    expect(Number(r.interest)).toBeGreaterThan(90);
  });

  it('formats the payment reference (paragraph 21(8))', () => {
    expect(paymentReference('ML-0042', '2026', 'F')).toBe('ML-0042-2026-F');
  });
});
