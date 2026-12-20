import { describe, expect, it } from 'vitest';
import { checkOutcome, normaliseName } from './rules';

const ignored = ['pty', 'ltd', 'cc'];
const good = { statusGood: true, returnGood: true };

describe('normaliseName', () => {
  it('ignores case, punctuation and legal-form words but keeps other words', () => {
    expect(normaliseName('Quokka Harbour Trading (Pty) Ltd', ignored)).toBe('quokka harbour trading');
    expect(normaliseName('QUOKKA  HARBOUR TRADING', ignored)).toBe('quokka harbour trading');
    expect(normaliseName('Quokka Harbor Trading', ignored)).not.toBe('quokka harbour trading');
  });
});

describe('checkOutcome', () => {
  const base = { found: true, registeredName: 'Quokka Harbour Trading (Pty) Ltd', claimedName: 'Quokka Harbour Trading', standing: good, ignored };
  it('answers each result code', () => {
    expect(checkOutcome({ ...base, found: false })).toEqual({ result: 'NOT_FOUND', reasons: ['NO_SUCH_REGISTRATION'] });
    expect(checkOutcome(base)).toEqual({ result: 'MATCH', reasons: [] });
    expect(checkOutcome({ ...base, claimedName: 'Quokka Harbor Trading' })).toEqual({ result: 'NAME_MISMATCH', reasons: ['NAME_DIFFERS'] });
    expect(checkOutcome({ ...base, standing: { statusGood: true, returnGood: false } })).toEqual({ result: 'NOT_IN_GOOD_STANDING', reasons: ['ANNUAL_RETURN_OVERDUE'] });
  });
  it('lists every reason and lets a wrong name win over standing', () => {
    expect(checkOutcome({ ...base, claimedName: 'Other', standing: { statusGood: false, returnGood: false } })).toEqual({ result: 'NAME_MISMATCH', reasons: ['NAME_DIFFERS', 'STATUS_NOT_IN_BUSINESS', 'ANNUAL_RETURN_OVERDUE'] });
  });
});
