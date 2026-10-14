import { describe, expect, it } from 'vitest';
import { matchBasis, normaliseName } from './matching';

describe('sanctions name matching', () => {
  const entry = { normalised_name: 'sandbox fixture person alpha', aliases: ['S. F. Alpha'] };

  it('normalises case, punctuation, and spacing', () => {
    expect(normaliseName('  Sandbox-Fixture   PERSON, Alpha ')).toBe('sandbox fixture person alpha');
  });

  it('matches exact normalised names', () => {
    expect(matchBasis(normaliseName('Sandbox Fixture Person Alpha'), entry)).toBe('exact');
  });

  it('matches aliases', () => {
    expect(matchBasis(normaliseName('s f alpha'), entry)).toBe('alias');
  });

  it('matches when every entry token appears in a longer name', () => {
    expect(matchBasis(normaliseName('Mr Sandbox Fixture Person Alpha Junior'), entry)).toBe('token_set');
  });

  it('does not match unrelated names', () => {
    expect(matchBasis(normaliseName('Jane Customer'), entry)).toBeNull();
  });
});
