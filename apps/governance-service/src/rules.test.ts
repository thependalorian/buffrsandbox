import { describe, expect, it } from 'vitest';
import { clocksFor, closeBlockers, needsStepUp, reviewDateProblem, type ClockRow } from './rules';

const rows: ClockRow[] = [
  { code: 'CLASSIFY', label: 'Classify', metadata: { hours: 24, from: 'DETECTED', strength: 'MUST', requirement: 'IR-10', applies_to: 'every incident' } },
  { code: 'NAM_CSIRT_MAJOR', label: 'NAM-CSIRT', metadata: { hours: 5, from: 'CLASSIFIED', strength: 'SHOULD', requirement: 'IR-11', applies_to: 'major incidents' } },
  { code: 'BROKEN', label: 'Broken', metadata: { hours: 'soon', from: 'DETECTED' } },
  { code: 'NOFROM', label: 'No from', metadata: { hours: 3 } },
];
const detected = new Date('2026-11-10T08:00:00Z');

describe('clocksFor', () => {
  it('counts a detection clock from detection and a classification clock only once classified', () => {
    const before = clocksFor(detected, null, rows, new Date('2026-11-10T09:00:00Z'));
    expect(before.map((c) => c.code)).toEqual(['CLASSIFY', 'NAM_CSIRT_MAJOR']);
    expect(before[0]).toMatchObject({ due_at: '2026-11-11T08:00:00.000Z', state: 'pending', hours: 24 });
    expect(before[1]).toMatchObject({ due_at: null, state: 'waiting_for_classification' });
    const after = clocksFor(detected, new Date('2026-11-10T10:00:00Z'), rows, new Date('2026-11-10T11:00:00Z'));
    expect(after[1]).toMatchObject({ due_at: '2026-11-10T15:00:00.000Z', state: 'pending' });
  });

  it('marks a missed deadline overdue', () => {
    const late = clocksFor(detected, null, rows, new Date('2026-11-11T08:00:01Z'));
    expect(late[0].state).toBe('overdue');
  });

  it('never invents a deadline from a malformed row', () => {
    expect(clocksFor(detected, null, rows, detected).some((c) => c.code === 'BROKEN' || c.code === 'NOFROM')).toBe(false);
  });
});

describe('closeBlockers', () => {
  it('lists the required events that are missing', () => {
    expect(closeBlockers(['LESSONS_LEARNED'], ['NOTE', 'CONTAINMENT'])).toEqual(['LESSONS_LEARNED']);
    expect(closeBlockers(['LESSONS_LEARNED'], ['LESSONS_LEARNED'])).toEqual([]);
    expect(closeBlockers([], [])).toEqual([]);
  });
});

describe('reviewDateProblem', () => {
  const now = new Date('2026-11-10T00:00:00Z');
  it('accepts a real future date inside the review window', () => {
    expect(reviewDateProblem('2027-02-10', now)).toBeNull();
  });
  it('refuses a past date, a distant date, an impossible date and a non-date', () => {
    expect(reviewDateProblem('2026-11-10', now)).toMatch(/future/);
    expect(reviewDateProblem('2028-01-01', now)).toMatch(/400 days/);
    expect(reviewDateProblem('2027-02-30', now)).toMatch(/real date/);
    expect(reviewDateProblem('next month', now)).toMatch(/like 2027/);
    expect(reviewDateProblem(undefined, now)).toMatch(/like 2027/);
  });
});

describe('needsStepUp', () => {
  it('asks for strong authentication on closing an incident and on approving or withdrawing a vendor', () => {
    expect(needsStepUp('incident_status', 'CLOSED')).toBe(true);
    expect(needsStepUp('incident_status', 'CONTAINED')).toBe(false);
    expect(needsStepUp('vendor_register_status', 'APPROVED')).toBe(true);
    expect(needsStepUp('vendor_register_status', 'WITHDRAWN')).toBe(true);
    expect(needsStepUp('vendor_register_status', 'UNDER_REVIEW')).toBe(false);
  });
});

import { completionProblem, requestDueAt, requestState } from './rules';

describe('data request rules', () => {
  const t0 = new Date('2026-11-10T08:00:00Z');
  it('counts the due time from receipt and never invents one from a bad row', () => {
    expect(requestDueAt(t0, 30)?.toISOString()).toBe('2026-12-10T08:00:00.000Z');
    for (const bad of [undefined, null, 'x', 0, -5, 400, Number.NaN]) expect(requestDueAt(t0, bad)).toBeNull();
  });
  it('calls an open request overdue after its due time and a finished one closed', () => {
    const due = new Date('2026-12-10T08:00:00Z');
    expect(requestState('RECEIVED', due, new Date('2026-12-01T00:00:00Z'))).toBe('open');
    expect(requestState('IN_PROGRESS', due, new Date('2026-12-11T00:00:00Z'))).toBe('overdue');
    expect(requestState('COMPLETED', due, new Date('2027-01-01T00:00:00Z'))).toBe('closed');
    expect(requestState('REFUSED', due, new Date('2027-01-01T00:00:00Z'))).toBe('closed');
  });
  it('lets a deletion request finish only when every disposition task is completed', () => {
    expect(completionProblem('DELETION', [])).toMatch(/needs a disposition task/);
    expect(completionProblem('DELETION', [{ status: 'COMPLETED', disposition_code: 'DELETE' }, { status: 'SCHEDULED', disposition_code: 'ANONYMISE' }])).toMatch(/1 disposition task not completed/);
    expect(completionProblem('DELETION', [{ status: 'COMPLETED', disposition_code: 'DELETE' }])).toBeNull();
    expect(completionProblem('ACCESS', [])).toBeNull();
  });
});
