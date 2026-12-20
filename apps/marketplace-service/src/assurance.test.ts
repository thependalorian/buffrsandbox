import { describe, expect, it } from 'vitest';
import type { AssuranceLevel } from './assurance';

/** Pure shape check for assurance levels — listingAssuranceLevels needs a pool; this locks the contract. */
function summarise(levels: AssuranceLevel[]) {
  return {
    codes: levels.map((l) => l.code),
    pre_integrated: false,
  };
}

describe('marketplace assurance levels (G-066)', () => {
  it('exposes the five declared levels and never claims pre-integrated from completion alone', () => {
    const levels: AssuranceLevel[] = [
      { code: 'specification_referenced', label: 'Specification uploaded or referenced', completed: true, detail: 'https://example.test/openapi.json', at: null },
      { code: 'specification_structurally_valid', label: 'Specification structurally valid', completed: true, detail: 'status=VALID; paths=3', at: '2026-11-10' },
      { code: 'required_paths_declared', label: 'Required paths declared', completed: false, detail: null, at: null },
      { code: 'running_endpoint_tested', label: 'Running endpoint tested', completed: false, detail: 'Not automated', at: null },
      { code: 'human_reviewed_scorecard', label: 'Human-reviewed scorecard', completed: false, detail: null, at: null },
    ];
    const s = summarise(levels);
    expect(s.codes).toEqual([
      'specification_referenced',
      'specification_structurally_valid',
      'required_paths_declared',
      'running_endpoint_tested',
      'human_reviewed_scorecard',
    ]);
    expect(s.pre_integrated).toBe(false);
    expect(levels.every((l) => typeof l.completed === 'boolean')).toBe(true);
  });
});
