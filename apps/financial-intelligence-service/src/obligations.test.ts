import { describe, expect, it } from 'vitest';
import { addWorkingDays, cashReportRequired, eftReportRequired, linkedCashGroups, retainUntil } from './obligations';

const th = { cash: 99999.99, cashItem5: 24999.99, eftDomestic: 99999.99 };

describe('FIA clocks and thresholds', () => {
  it('counts 15 working days for a suspicious transaction report, skipping weekends and holidays', () => {
    expect(addWorkingDays(new Date('2026-10-16T08:00:00Z'), 15)).toBe('2026-11-06'); // Friday + 15 working days
    expect(addWorkingDays(new Date('2026-10-16T08:00:00Z'), 5)).toBe('2026-10-23');
    expect(addWorkingDays(new Date('2026-10-16T08:00:00Z'), 5, ['2026-10-19'])).toBe('2026-10-26');
    expect(addWorkingDays(new Date('2026-10-17T08:00:00Z'), 1)).toBe('2026-10-19'); // from a Saturday
  });

  it('reports cash above the threshold, with the lower threshold for item 5', () => {
    expect(cashReportRequired(99999.99, th, false)).toBe(false);
    expect(cashReportRequired(100000, th, false)).toBe(true);
    expect(cashReportRequired(25000, th, true)).toBe(true);
    expect(cashReportRequired(24999.99, th, true)).toBe(false);
  });

  it('always reports cross-border transfers and domestic ones above the threshold', () => {
    expect(eftReportRequired(1, true, th)).toBe(true);
    expect(eftReportRequired(99999.99, false, th)).toBe(false);
    expect(eftReportRequired(100000, false, th)).toBe(true);
  });

  it('links sub-threshold cash deposits on one account inside 24 hours that add past the threshold', () => {
    const txs = [
      { at: '2026-10-15T09:00:00Z', amount: 60000, account: 'A' },
      { at: '2026-10-15T20:00:00Z', amount: 50000, account: 'A' },
      { at: '2026-10-17T09:00:00Z', amount: 90000, account: 'A' },
      { at: '2026-10-15T10:00:00Z', amount: 60000, account: 'B' },
    ];
    const g = linkedCashGroups(txs, 99999.99, 24);
    expect(g).toHaveLength(1);
    expect(g[0].map((x) => x.amount)).toEqual([60000, 50000]);
  });

  it('keeps records five years from the end date', () => {
    expect(retainUntil('2026-10-16', 5)).toBe('2031-10-16');
  });
});
