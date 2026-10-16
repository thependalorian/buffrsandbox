import { describe, expect, it } from 'vitest';
import { decideDeathEvent, hashNationalId, matchOutcome, reviewStateOf, stateAfterMatch } from './rules';

describe('hashNationalId', () => {
  it('is stable, ignores spaces, depends on the pepper and never contains the number', () => {
    const h = hashNationalId('800101 0012345', 'p1');
    expect(h).toBe(hashNationalId('8001010012345', 'p1'));
    expect(h).not.toBe(hashNationalId('8001010012345', 'p2'));
    expect(h).toHaveLength(64);
    expect(h).not.toContain('8001010012345');
  });
});

describe('death review', () => {
  it('follows the latest event', () => {
    expect(reviewStateOf(null)).toBe('NONE');
    expect(reviewStateOf('SIGNALLED')).toBe('PENDING_REVIEW');
    expect(reviewStateOf('CONFIRMED')).toBe('CONFIRMED');
    expect(reviewStateOf('DISPUTED')).toBe('DISPUTED');
  });

  it('opens on a signal, confirms only an open one, and lets a dispute reverse a confirmation', () => {
    expect(decideDeathEvent('SIGNALLED', 'NONE')).toEqual({ ok: true, next: 'SIGNALLED' });
    expect(decideDeathEvent('SIGNALLED', 'DISPUTED')).toEqual({ ok: true, next: 'SIGNALLED' });
    expect(decideDeathEvent('SIGNALLED', 'PENDING_REVIEW')).toEqual({ ok: false, error: 'signal_already_pending' });
    expect(decideDeathEvent('CONFIRMED', 'NONE')).toEqual({ ok: false, error: 'no_open_signal' });
    expect(decideDeathEvent('CONFIRMED', 'PENDING_REVIEW')).toEqual({ ok: true, next: 'CONFIRMED' });
    expect(decideDeathEvent('DISPUTED', 'CONFIRMED')).toEqual({ ok: true, next: 'DISPUTED' });
    expect(decideDeathEvent('DISPUTED', 'NONE')).toEqual({ ok: false, error: 'no_signal_to_dispute' });
    expect(decideDeathEvent('DISPUTED', 'DISPUTED')).toEqual({ ok: false, error: 'already_disputed' });
  });
});

describe('match outcome', () => {
  const base = { found: true, review: 'NONE' as const, lastMatchedAt: null, staleAfterDays: 180 };
  const now = new Date('2026-10-16T00:00:00Z');
  it('answers not found, matched, stale and deceased', () => {
    expect(matchOutcome({ ...base, found: false, now })).toBe('NOT_FOUND');
    expect(matchOutcome({ ...base, now })).toBe('MATCHED');
    expect(matchOutcome({ ...base, lastMatchedAt: new Date('2026-04-01T00:00:00Z'), now })).toBe('STALE');
    expect(matchOutcome({ ...base, lastMatchedAt: new Date('2026-09-01T00:00:00Z'), now })).toBe('MATCHED');
    expect(matchOutcome({ ...base, review: 'PENDING_REVIEW', now })).toBe('DECEASED_FLAGGED');
    expect(matchOutcome({ ...base, status: 'DECEASED', lastMatchedAt: new Date('2020-01-01'), now })).toBe('DECEASED_FLAGGED');
  });
  it('moves the identity state, leaving a death review to the operator', () => {
    expect(stateAfterMatch('PENDING', 'MATCHED')).toBe('MATCHED');
    expect(stateAfterMatch('MATCHED', 'STALE')).toBe('STALE');
    expect(stateAfterMatch('MATCHED', 'NOT_FOUND')).toBe('FAILED');
    expect(stateAfterMatch('MATCHED', 'PENDING')).toBe('MATCHED');
    expect(stateAfterMatch('PENDING', 'PENDING')).toBe('PENDING');
    expect(stateAfterMatch('MATCHED', 'DECEASED_FLAGGED')).toBe('MATCHED');
    expect(stateAfterMatch('DECEASED', 'MATCHED')).toBe('DECEASED');
  });
});
