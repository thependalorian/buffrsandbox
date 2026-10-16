import { describe, expect, it } from 'vitest';
import { computeLifeStatus, dueAt, paymentClearance, verificationTier } from './rules';

const intervals = { MOBILE: 30, PHYSICAL: 90 };
const now = new Date('2026-10-16T00:00:00Z');
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);

describe('life status', () => {
  it('is deceased first, unknown without any check, alive inside every period, overdue once any period is missed', () => {
    expect(computeLifeStatus(true, { MOBILE: daysAgo(1) }, intervals, now)).toBe('DECEASED');
    expect(computeLifeStatus(false, {}, intervals, now)).toBe('UNKNOWN');
    expect(computeLifeStatus(false, { MOBILE: daysAgo(29) }, intervals, now)).toBe('ALIVE');
    expect(computeLifeStatus(false, { MOBILE: daysAgo(31) }, intervals, now)).toBe('OVERDUE');
    expect(computeLifeStatus(false, { MOBILE: daysAgo(5), PHYSICAL: daysAgo(91) }, intervals, now)).toBe('OVERDUE');
    expect(computeLifeStatus(false, { MOBILE: daysAgo(5), PHYSICAL: daysAgo(60) }, intervals, now)).toBe('ALIVE');
  });
  it('computes due dates and names the latest tier', () => {
    expect(dueAt(daysAgo(10), 30)?.toISOString()).toBe(daysAgo(-20).toISOString());
    expect(dueAt(null, 30)).toBeNull();
    expect(verificationTier({})).toBeNull();
    expect(verificationTier({ MOBILE: daysAgo(2), PHYSICAL: daysAgo(10) })).toBe('MOBILE');
    expect(verificationTier({ MOBILE: daysAgo(20), PHYSICAL: daysAgo(10) })).toBe('PHYSICAL');
  });
});

describe('payment clearance', () => {
  it('clears only a matched, living, recently checked person', () => {
    expect(paymentClearance({ identityStatus: 'MATCHED', deathReview: 'NONE', life: 'ALIVE' })).toEqual({ cleared: true, reasons: [] });
  });
  it('reports every reason that applies', () => {
    expect(paymentClearance({ identityStatus: 'MATCHED', deathReview: 'PENDING_REVIEW', life: 'ALIVE' }).reasons).toEqual(['DEATH_SIGNAL_PENDING']);
    expect(paymentClearance({ identityStatus: 'DECEASED', deathReview: 'CONFIRMED', life: 'DECEASED' })).toEqual({ cleared: false, reasons: ['DECEASED'] });
    expect(paymentClearance({ identityStatus: 'STALE', deathReview: 'NONE', life: 'OVERDUE' }).reasons).toEqual(['IDENTITY_NOT_MATCHED', 'LIFE_OVERDUE']);
    expect(paymentClearance({ identityStatus: 'PENDING', deathReview: 'NONE', life: 'UNKNOWN' }).reasons).toEqual(['IDENTITY_NOT_MATCHED', 'LIFE_UNKNOWN']);
    expect(paymentClearance({ identityStatus: 'DISPUTED', deathReview: 'DISPUTED', life: 'ALIVE' }).reasons).toEqual(['IDENTITY_NOT_MATCHED']);
  });
});
