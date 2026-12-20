import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INSTITUTION_PACKS } from '../../institution-packs/src/index';
import { PHASES, SCENARIOS } from './scenarios';

const ROOT = join(process.cwd(), '../..');
const baPath = (dir: string, file: string) => join(ROOT, 'docs/institutions', dir, 'bian', file);

describe('institution scenarios', () => {
  it('has unique ids and a known phase for every scenario', () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length);
    for (const s of SCENARIOS) expect(PHASES).toContain(s.phase);
  });

  it('covers every institution in each of the product, payment and risk phases', () => {
    for (const p of INSTITUTION_PACKS) {
      const phases = SCENARIOS.filter((s) => s.institution_code === p.code).map((s) => s.phase);
      for (const need of ['PRODUCT_SYNC', 'PAYMENT_REALISM', 'RISK_DEMO']) expect(phases, `${p.code} ${need}`).toContain(need);
    }
  });

  it('cites a BA file that exists for every scenario', () => {
    for (const s of SCENARIOS) {
      const dir = INSTITUTION_PACKS.find((p) => p.code === s.institution_code)!.ba_dir;
      expect(existsSync(baPath(dir, s.ba_file)), `${s.id} -> ${dir}/${s.ba_file}`).toBe(true);
    }
  });

  it('names an existing test for every executed scenario', () => {
    for (const s of SCENARIOS.filter((x) => x.executed_by)) expect(existsSync(join(ROOT, s.executed_by!)), s.id).toBe(true);
  });

  it('keeps every Documented-gap scenario off the live rails', () => {
    const gaps = SCENARIOS.filter((s) => s.fidelity === 'Documented-gap' && s.phase !== 'RISK_DEMO');
    expect(gaps.length).toBe(INSTITUTION_PACKS.flatMap((p) => p.documented_gaps).length);
    for (const s of gaps) { expect(s.runs_on).toBeNull(); expect(s.executed_by).toBeNull(); }
  });
});
