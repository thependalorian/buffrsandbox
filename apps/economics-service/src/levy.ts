/**
 * NAMFISA levy arithmetic, Government Notice 265 of 2017. Pure functions over integer cents so rounding is exact:
 * the rate is held as a decimal string and applied with BigInt, half up. Dates are UTC calendar dates.
 */

export type LevyRule =
  | { kind: 'PERCENT_OF_BASE'; rate_percent: string; broker_rate_percent?: string; payee_cap_percent?: string }
  | { kind: 'MONTHLY_AVERAGE'; rate_percent: string }
  | { kind: 'PER_EVENT'; rate_percent: string; due_days_after_event: number }
  | { kind: 'FLAT_ANNUAL'; flat_nad: string; due_month_day: string };

export const toCents = (nad: string | number): bigint => {
  const [i, f = ''] = String(nad).split('.');
  if (!/^-?\d+$/.test(i) || !/^\d{0,2}$/.test(f)) throw new Error('amount_must_have_at_most_two_decimals');
  const neg = i.startsWith('-');
  const c = BigInt(i.replace('-', '')) * 100n + BigInt(f.padEnd(2, '0') || '0');
  return neg ? -c : c;
};

export const fromCents = (c: bigint): string => {
  const neg = c < 0n;
  const a = neg ? -c : c;
  return `${neg ? '-' : ''}${a / 100n}.${String(a % 100n).padStart(2, '0')}`;
};

/** base cents x rate percent, rounded half up to the cent. The rate may have up to five decimals. */
export function applyRate(baseCents: bigint, ratePercent: string): bigint {
  const [i, f = ''] = ratePercent.split('.');
  if (!/^\d+$/.test(i) || !/^\d{0,5}$/.test(f)) throw new Error('rate_must_have_at_most_five_decimals');
  const scale = 10n ** BigInt(f.length);
  const num = baseCents * (BigInt(i) * scale + BigInt(f || '0'));
  const den = 100n * scale;
  const neg = num < 0n;
  const a = neg ? -num : num;
  const q = (a * 2n + den) / (2n * den);
  return neg ? -q : q;
}

export type ScheduleInput = {
  /** Base for the first six months, the whole year and the audited whole year. Monthly rules take twelve month-end values instead. */
  firstHalfBase?: string;
  yearBase?: string;
  auditedBase?: string;
  monthEndValues?: string[];
  /** Provisional payments already made. */
  firstPaid?: string;
  secondPaid?: string;
};

export type LevyBreakdown = {
  first_provisional: string;
  second_provisional: string;
  final_levy: string;
  final_payment: string;
  total_levy: string;
};

/** The three payments for a percentage or monthly rule (paragraph 21): first provisional, second provisional after deducting the first, final after deducting both. */
export function levySchedule(rule: LevyRule, input: ScheduleInput): LevyBreakdown {
  if (rule.kind === 'FLAT_ANNUAL') return { first_provisional: '0.00', second_provisional: '0.00', final_levy: rule.flat_nad, final_payment: rule.flat_nad, total_levy: rule.flat_nad };
  if (rule.kind === 'PER_EVENT') {
    const t = applyRate(toCents(input.yearBase ?? '0'), rule.rate_percent);
    return { first_provisional: '0.00', second_provisional: '0.00', final_levy: fromCents(t), final_payment: fromCents(t), total_levy: fromCents(t) };
  }
  let first: bigint;
  let year: bigint;
  let audited: bigint;
  if (rule.kind === 'MONTHLY_AVERAGE') {
    const v = input.monthEndValues;
    if (!v || v.length !== 12) throw new Error('twelve_month_end_values_required');
    const c = v.map(toCents);
    const sum = (a: bigint[]) => a.reduce((x, y) => x + y, 0n);
    // each month contributes rate x 1/12 of its month-end value
    const part = (a: bigint[]) => (applyRate(sum(a), rule.rate_percent) * 2n + 12n) / 24n;
    first = part(c.slice(0, 6));
    year = part(c);
    audited = year;
    const second = year - first;
    return finish(first, second, audited, input);
  }
  first = applyRate(toCents(input.firstHalfBase ?? '0'), rule.rate_percent);
  year = applyRate(toCents(input.yearBase ?? '0'), rule.rate_percent);
  audited = applyRate(toCents(input.auditedBase ?? input.yearBase ?? '0'), rule.rate_percent);
  return finish(first, year - first, audited, input);
}

function finish(first: bigint, second: bigint, audited: bigint, input: ScheduleInput): LevyBreakdown {
  const paid = toCents(input.firstPaid ?? fromCents(first)) + toCents(input.secondPaid ?? fromCents(second));
  return {
    first_provisional: fromCents(first),
    second_provisional: fromCents(second),
    final_levy: fromCents(audited),
    final_payment: fromCents(audited - paid),
    total_levy: fromCents(audited),
  };
}

/** A levy on a broker's premiums: the insurer pays the broker rate, but the payee may not be charged more than the cap (paragraphs 3 and 4). */
export function brokerLevy(rule: Extract<LevyRule, { kind: 'PERCENT_OF_BASE' }>, brokerPremiums: string): { levy: string; payee_ceiling: string } {
  if (!rule.broker_rate_percent || !rule.payee_cap_percent) throw new Error('rule_has_no_broker_rate');
  return {
    levy: fromCents(applyRate(toCents(brokerPremiums), rule.broker_rate_percent)),
    payee_ceiling: fromCents(applyRate(toCents(brokerPremiums), rule.payee_cap_percent)),
  };
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Due dates (paragraph 21(2) and (3)): the 25th of the month after the first six months and after the year end; the final by the last day of the twelfth month after the year end. A Sunday or public holiday moves a date to the next business day. */
export function dueDates(financialYearStart: string, publicHolidays: string[] = []): { first: string; second: string; final: string } {
  const [y, m] = financialYearStart.split('-').map(Number);
  const hol = new Set(publicHolidays);
  const roll = (d: Date) => {
    while (d.getUTCDay() === 0 || hol.has(ymd(d))) d = new Date(d.getTime() + 86_400_000);
    return d;
  };
  const first = roll(new Date(Date.UTC(y, m - 1 + 6, 25)));
  const second = roll(new Date(Date.UTC(y, m - 1 + 12, 25)));
  const final = roll(new Date(Date.UTC(y, m - 1 + 24, 0)));
  return { first: ymd(first), second: ymd(second), final: ymd(final) };
}

/** Simple interest at a yearly percent for whole days between two dates; never more than the overdue amount (paragraph 22). */
export function overdueInterest(overdueCents: bigint, ratePercentPerYear: string, dueDate: string, paidDate: string): bigint {
  const days = Math.max(0, Math.round((Date.parse(paidDate) - Date.parse(dueDate)) / 86_400_000));
  const raw = applyRate(overdueCents * BigInt(days), ratePercentPerYear) / 365n;
  return raw > overdueCents ? overdueCents : raw;
}

/** Interest on the shortfall when the two provisional payments are less than the threshold percent of the final levy (paragraph 21(4) and (5)). */
export function provisionalShortfallInterest(finalLevy: string, provisionalPaid: string, thresholdPercent: string, ratePercentPerYear: string, secondDue: string, finalPaidDate: string): { shortfall: string; interest: string } {
  const need = applyRate(toCents(finalLevy), thresholdPercent);
  const paid = toCents(provisionalPaid);
  if (paid >= need) return { shortfall: '0.00', interest: '0.00' };
  const shortfall = need - paid;
  return { shortfall: fromCents(shortfall), interest: fromCents(overdueInterest(shortfall, ratePercentPerYear, secondDue, finalPaidDate)) };
}

/** Payment references (paragraph 21(8)): licence number, financial year, then 1, 2 or F. */
export const paymentReference = (licenceNumber: string, financialYear: string, which: '1' | '2' | 'F') => `${licenceNumber}-${financialYear}-${which}`;
