import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIDELITY_TAGS, INSTITUTION_PACKS, readBianFile } from './index';

const ROOT = join(process.cwd(), '../..');
const seed = readFileSync(join(ROOT, 'apps/synthetic-data-service/src/seed.ts'), 'utf8');

describe('institution packs', () => {
  it('lists the five institutions once each, with a landscape and a BA folder on disk', () => {
    expect(INSTITUTION_PACKS.map((p) => p.code).sort()).toEqual(['BW', 'FNB', 'NAMPOST', 'NED', 'SB']);
    for (const p of INSTITUTION_PACKS) {
      expect(existsSync(join(ROOT, 'docs/institutions', p.landscape)), p.code).toBe(true);
      expect(existsSync(join(ROOT, 'docs/institutions', p.ba_dir, 'bian/README.md')), p.code).toBe(true);
      expect(p.channels.length).toBeGreaterThan(0);
    }
  });

  it('maps each priority Documented-gap to a line in its BA file', () => {
    const wanted = ['EasyWallet', 'Agri Current / Agri-Selekt', 'eWallet / digital wallet', 'PayPulse / digital wallet', 'MobiMoney', 'Digital Grant Account', 'PostFin lending'];
    const labels = INSTITUTION_PACKS.flatMap((p) => p.documented_gaps.map((g) => g.label));
    for (const w of wanted) expect(labels).toContain(w);
    for (const p of INSTITUTION_PACKS) for (const g of p.documented_gaps) {
      expect(FIDELITY_TAGS).toContain(g.tag);
      const text = readFileSync(join(ROOT, 'docs/institutions', p.ba_dir, 'bian', g.ba_file), 'utf8').toLowerCase();
      expect(text, `${g.code} in ${p.ba_dir}/${g.ba_file}`).toContain(g.ba_keyword.toLowerCase());
    }
  });

  it('never seeds a Documented-gap label as a balance product', () => {
    for (const g of INSTITUTION_PACKS.flatMap((p) => p.documented_gaps)) expect(seed, g.label).not.toContain(`name: '${g.label}'`);
    for (const bad of ['PostFin', 'Digital Grant Account', 'EasyWallet', 'PayPulse', 'MobiMoney', 'eWallet']) expect(seed).not.toContain(bad);
  });

  it('marks PostFin as not seeded for the credit licence posture', () => {
    const pf = INSTITUTION_PACKS.find((p) => p.code === 'NAMPOST')!.documented_gaps.find((g) => g.code === 'NAMPOST-FS-08');
    expect(pf?.seed_policy).toBe('NOT_SEEDED_NO_CREDIT_LICENCE');
  });
});

describe('readBianFile', () => {
  it('reads a registered pack file and refuses anything else', () => {
    expect(readBianFile('fnb-namibia', 'ba_finance_and_risk_management.md').length).toBeGreaterThan(100);
    expect(() => readBianFile('../etc', 'passwd.md')).toThrow('unknown_institution_pack_file');
    expect(() => readBianFile('fnb-namibia', '../../README.md')).toThrow('unknown_institution_pack_file');
  });
});
