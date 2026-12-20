import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INSTITUTIONS, seededRandom } from './seed.js';

describe('seededRandom', () => {
  it('returns the same sequence for the same seed', () => {
    const a = seededRandom(20261110);
    const b = seededRandom(20261110);
    expect(Array.from({ length: 20 }, () => a())).toEqual(Array.from({ length: 20 }, () => b()));
  });

  it('differs for a different seed and stays in [0, 1)', () => {
    const a = seededRandom(1);
    const b = seededRandom(2);
    const first = Array.from({ length: 20 }, () => a());
    expect(first).not.toEqual(Array.from({ length: 20 }, () => b()));
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});

describe('seeded products', () => {
  it('keeps every account_type within the varchar(32) column', () => {
    const tooLong = INSTITUTIONS.flatMap((i) => i.products.map((p) => p.name)).filter((n) => n.length > 32);
    expect(tooLong).toEqual([]);
  });
});

describe('landscape and seed agree', () => {
  const landscapes: Record<string, string> = {
    BW: 'BANK_WINDHOEK',
    FNB: 'FNB_NAMIBIA',
    NED: 'NEDBANK_NAMIBIA',
    SB: 'STANDARD_BANK_NAMIBIA',
    NAMPOST: 'NAMPOST',
  };
  for (const institution of INSTITUTIONS.filter((i) => landscapes[i.code])) {
    it(`${institution.code} landscape names every seeded product verbatim`, () => {
      const file = resolve(__dirname, `../../../docs/institutions/${landscapes[institution.code]}_SERVICE_LANDSCAPE.md`);
      const text = readFileSync(file, 'utf8').toLowerCase();
      expect(institution.products.map((p) => p.name).filter((n) => !text.includes(n.toLowerCase()))).toEqual([]);
    });
  }
});
