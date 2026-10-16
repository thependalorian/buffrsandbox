/**
 * Proof-of-life rules, free of I/O. A person is proven alive by repeating checks on a schedule: each method has a period (configuration,
 * type_definition proof_of_life_method). The clearance gate decides whether a payment to this person may go ahead.
 */
export type Method = 'MOBILE' | 'PHYSICAL';
export type LifeStatus = 'ALIVE' | 'OVERDUE' | 'UNKNOWN' | 'DECEASED';
export type Intervals = Record<Method, number>;
export type LastPassed = Partial<Record<Method, Date | null>>;

const addDays = (from: Date, days: number): Date => new Date(from.getTime() + days * 86_400_000);

export const dueAt = (last: Date | null | undefined, days: number): Date | null => (last ? addDays(last, days) : null);

export function computeLifeStatus(deceased: boolean, last: LastPassed, intervals: Intervals, now: Date = new Date()): LifeStatus {
  if (deceased) return 'DECEASED';
  const methods = (Object.keys(intervals) as Method[]).filter((m) => last[m]);
  if (methods.length === 0) return 'UNKNOWN';
  return methods.some((m) => (dueAt(last[m], intervals[m]) as Date).getTime() < now.getTime()) ? 'OVERDUE' : 'ALIVE';
}

/** The method of the most recent passed check, or null. */
export function verificationTier(last: LastPassed): Method | null {
  const entries = (Object.entries(last) as Array<[Method, Date | null | undefined]>).filter(([, d]) => d);
  if (entries.length === 0) return null;
  return entries.sort((a, b) => (b[1] as Date).getTime() - (a[1] as Date).getTime())[0][0];
}

export type Reason = 'DEATH_SIGNAL_PENDING' | 'DECEASED' | 'IDENTITY_NOT_MATCHED' | 'LIFE_OVERDUE' | 'LIFE_UNKNOWN';

/** Every reason that applies is reported, not just the first, so an operator sees all that must be fixed. */
export function paymentClearance(input: { identityStatus: string; deathReview: string; life: LifeStatus }): { cleared: boolean; reasons: Reason[] } {
  const reasons: Reason[] = [];
  if (input.life === 'DECEASED' || input.identityStatus === 'DECEASED' || input.deathReview === 'CONFIRMED') reasons.push('DECEASED');
  if (input.deathReview === 'PENDING_REVIEW') reasons.push('DEATH_SIGNAL_PENDING');
  if (input.identityStatus !== 'MATCHED' && input.identityStatus !== 'DECEASED') reasons.push('IDENTITY_NOT_MATCHED');
  if (input.life === 'OVERDUE') reasons.push('LIFE_OVERDUE');
  if (input.life === 'UNKNOWN') reasons.push('LIFE_UNKNOWN');
  return { cleared: reasons.length === 0, reasons };
}
