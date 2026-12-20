import { describe, expect, it } from 'vitest';
import type { CorpusProvision, ModelClient } from './detector';
import { runPrecheck, runCompare } from './analysis';

const P: CorpusProvision[] = [
  { citation_code: 'A-1', instrument_code: 'ACT-A', issuer_code: 'BON', text: 'A payment institution shall retain audited statements for five years.' },
  { citation_code: 'B-1', instrument_code: 'REG-B', issuer_code: 'CRAN', text: 'Application to renew is made at least 60 days before expiry.' },
];

describe('runPrecheck', () => {
  it('parses a valid response and grounds citations', async () => {
    const client: ModelClient = {
      complete: async () => JSON.stringify({
        summary: 'one conflict',
        total_conflicts: 1,
        high_priority: 1,
        confidence_score: 0.8,
        findings: [{ title: 't', description: 'd', severity: 'high', recommended_action: 'r', rationale: 'x', citations: [{ citation_code: 'A-1', verbatim_quote: 'retain audited statements for five years' }] }],
      }),
    };
    const r = await runPrecheck(client, 'Draft', 'draft text', P);
    expect(r.total_conflicts).toBe(1);
    expect(r.high_priority).toBe(1);
    expect(r.findings[0].citations[0].citation_code).toBe('A-1');
  });
  it('drops findings whose citations are not grounded', async () => {
    const client: ModelClient = {
      complete: async () => JSON.stringify({
        summary: 's', total_conflicts: 1, high_priority: 0, confidence_score: 0.5,
        findings: [{ title: 't', description: 'd', severity: 'low', recommended_action: 'r', rationale: 'x', citations: [{ citation_code: 'A-1', verbatim_quote: 'invented words' }] }],
      }),
    };
    const r = await runPrecheck(client, 'Draft', 'draft text', P);
    expect(r.findings).toHaveLength(0);
    expect(r.total_conflicts).toBe(0);
  });
  it('handles malformed output', async () => {
    const client: ModelClient = { complete: async () => 'not json' };
    const r = await runPrecheck(client, 'Draft', 'draft text', P);
    expect(r.findings).toEqual([]);
  });
});

describe('runCompare', () => {
  it('parses a valid response', async () => {
    const client: ModelClient = {
      complete: async () => JSON.stringify({
        executive_summary: 'summary',
        harmonisation_score: 0.7,
        key_friction_points: ['fp'],
        coordination_recommendations: ['rec'],
        gaps: [{ gap_id: 'G1', description: 'gap', divergence_type: 'x', priority: 'high', harmonisation_recommendation: 'fix' }],
      }),
    };
    const r = await runCompare(client, 'A', 'B', { issuer_code: 'BON' }, { issuer_code: 'CRAN' }, 'topic', P);
    expect(r.total_gaps).toBe(1);
    expect(r.harmonisation_score).toBe(0.7);
    expect(r.key_friction_points).toEqual(['fp']);
  });
  it('handles malformed output', async () => {
    const client: ModelClient = { complete: async () => '{}' };
    const r = await runCompare(client, 'A', 'B', {}, {}, 'topic', P);
    expect(r.gaps).toEqual([]);
    expect(r.harmonisation_score).toBe(0);
  });
});
