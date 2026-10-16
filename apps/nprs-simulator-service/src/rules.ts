/**
 * Rules of the population register simulation, kept free of I/O so they can be tested directly.
 * State words come from type_definition (nprs_identity_state, nprs_death_event_type, nprs_match_result); only the transitions live here.
 */
import { createHmac } from 'node:crypto';

export type DeathEvent = 'SIGNALLED' | 'CONFIRMED' | 'DISPUTED';
export type DeathReview = 'NONE' | 'PENDING_REVIEW' | 'CONFIRMED' | 'DISPUTED';
export type MatchResult = 'MATCHED' | 'NOT_FOUND' | 'PENDING' | 'STALE' | 'DECEASED_FLAGGED';

/** An identity number is never stored or logged: only this keyed hash is. The pepper keeps a leaked table from being reversed by guessing numbers. */
export function hashNationalId(nationalId: string, pepper: string): string {
  return createHmac('sha256', pepper).update(nationalId.replace(/\s+/g, '')).digest('hex');
}

/** The review state is whatever the latest death event says. */
export function reviewStateOf(latest: DeathEvent | null | undefined): DeathReview {
  if (!latest) return 'NONE';
  return latest === 'SIGNALLED' ? 'PENDING_REVIEW' : latest;
}

export type Decision = { ok: true; next: DeathEvent } | { ok: false; error: string };

/** A signal opens a review; an operator may confirm only an open one; a dispute needs some signal on record and reverses a confirmation too. */
export function decideDeathEvent(action: DeathEvent, current: DeathReview): Decision {
  if (action === 'SIGNALLED') return current === 'PENDING_REVIEW' ? { ok: false, error: 'signal_already_pending' } : current === 'CONFIRMED' ? { ok: false, error: 'already_confirmed' } : { ok: true, next: 'SIGNALLED' };
  if (action === 'CONFIRMED') return current === 'PENDING_REVIEW' ? { ok: true, next: 'CONFIRMED' } : { ok: false, error: current === 'CONFIRMED' ? 'already_confirmed' : 'no_open_signal' };
  return current === 'NONE' ? { ok: false, error: 'no_signal_to_dispute' } : current === 'DISPUTED' ? { ok: false, error: 'already_disputed' } : { ok: true, next: 'DISPUTED' };
}

/** What the register answers to a match request. A deceased flag beats a stale record; a stale record beats a match. */
export function matchOutcome(input: { found: boolean; status?: string; review: DeathReview; lastMatchedAt: Date | null; staleAfterDays: number; now?: Date }): MatchResult {
  if (!input.found) return 'NOT_FOUND';
  if (input.status === 'DECEASED' || input.review === 'CONFIRMED' || input.review === 'PENDING_REVIEW') return 'DECEASED_FLAGGED';
  const now = input.now ?? new Date();
  if (input.lastMatchedAt && now.getTime() - input.lastMatchedAt.getTime() > input.staleAfterDays * 86_400_000) return 'STALE';
  return 'MATCHED';
}

/** The identity state a record moves to after a match answer. A record under review keeps its state until an operator decides. */
export function stateAfterMatch(current: string, result: MatchResult): string {
  if (current === 'DECEASED' || current === 'DISPUTED' && result === 'DECEASED_FLAGGED') return current;
  if (result === 'MATCHED') return 'MATCHED';
  if (result === 'STALE') return 'STALE';
  if (result === 'NOT_FOUND') return 'FAILED';
  if (result === 'PENDING') return current === 'MATCHED' ? 'MATCHED' : 'PENDING';
  return current; // DECEASED_FLAGGED: the death review decides
}
