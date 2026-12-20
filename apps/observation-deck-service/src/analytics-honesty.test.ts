import { describe, expect, it } from 'vitest';
import { averageDays, countByState } from './analytics-honesty';

describe('case and cohort analytics honesty (G-070)', () => {
  it('returns null for average days when no complete date pairs exist (absent ≠ zero)', () => {
    expect(averageDays([])).toBeNull();
    expect(averageDays([{ start: null, end: null }])).toBeNull();
    expect(averageDays([{ start: '2026-01-01', end: null }])).toBeNull();
  });

  it('averages only rows with both dates', () => {
    expect(
      averageDays([
        { start: '2026-01-01T00:00:00Z', end: '2026-01-11T00:00:00Z' },
        { start: '2026-01-01T00:00:00Z', end: null },
      ]),
    ).toBe(10);
  });

  it('counts applications by actual state without inventing missing states as zero', () => {
    expect(countByState([{ status: 'SUBMITTED' }, { status: 'SUBMITTED' }, { status: 'TESTING' }])).toEqual({
      SUBMITTED: 2,
      TESTING: 1,
    });
    expect(countByState([])).toEqual({});
  });
});
