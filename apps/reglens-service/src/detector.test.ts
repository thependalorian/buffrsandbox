import { describe, expect, it } from 'vitest';
import { assessPack, parsePack } from './risk-demo';
import { citationsAreGrounded, ModelDetector, ModelNotConfigured, NotConfiguredModelClient, quoteOf, RuleBasedDetector, measuresIn, type CorpusProvision, type DetectionRule, type ModelClient } from './detector';

const P: CorpusProvision[] = [
  { citation_code: 'A-1', instrument_code: 'ACT-A', issuer_code: 'PARLIAMENT', text: 'The holder must renew the licence within 90 days before expiry. Fine not exceeding N$ 100 000.' },
  { citation_code: 'B-1', instrument_code: 'REG-B', issuer_code: 'CRAN', text: 'Application to renew is made at least 60 days before expiry.' },
  { citation_code: 'B-2', instrument_code: 'REG-B', issuer_code: 'CRAN', text: 'Another renew rule in the same instrument.' },
  { citation_code: 'C-1', instrument_code: 'GN-C', issuer_code: 'BON', text: 'Unrelated text about fees.' },
];
const RULES: DetectionRule[] = [
  { code: 'RENEWAL', label: 'Renewal periods', finding_type_code: 'HORIZONTAL', keywords_all: ['renew'], min_instruments: 2 },
  { code: 'FEES', label: 'Fees', finding_type_code: 'HORIZONTAL', keywords_all: ['fees'], min_instruments: 2 },
];

describe('rule-based detector', () => {
  it('fires when two instruments match, one citation per instrument, and flags differing figures', async () => {
    const out = await new RuleBasedDetector(RULES).detect(P);
    expect(out).toHaveLength(1);
    expect(out[0].rule_code).toBe('RENEWAL');
    expect(out[0].citations.map((c) => c.citation_code)).toEqual(['A-1', 'B-1']);
    expect(out[0].summary).toContain('differ');
    expect(out[0].confidence).toBe(0.6);
  });
  it('is deterministic and every quote is an exact slice of its provision', async () => {
    const a = await new RuleBasedDetector(RULES).detect(P);
    const b = await new RuleBasedDetector(RULES).detect([...P].reverse());
    expect(b).toEqual(a);
    expect(citationsAreGrounded(a[0], P)).toBe(true);
  });
  it('does not fire below the instrument minimum and extracts figures', async () => {
    expect(await new RuleBasedDetector(RULES).detect([P[1], P[2]])).toEqual([]);
    expect(measuresIn(P[0].text)).toEqual(['90 days', 'N$ 100 000']);
    expect(quoteOf('word '.repeat(60), 20).length).toBeLessThanOrEqual(20);
  });
});

describe('model detector behind the adapter', () => {
  const good = { finding_type_code: 'HORIZONTAL', title: 't', summary: 's', confidence: 3, citations: [{ citation_code: 'A-1', verbatim_quote: 'must renew the licence within 90 days' }] };
  const client = (reply: string): ModelClient => ({ complete: async () => reply });
  it('keeps grounded findings, clamps confidence, and drops invented quotes, unknown codes and unknown types', async () => {
    const bad = { ...good, citations: [{ citation_code: 'A-1', verbatim_quote: 'invented words' }] };
    const unknown = { ...good, citations: [{ citation_code: 'ZZ-9', verbatim_quote: 'x' }] };
    const type = { ...good, finding_type_code: 'MADE_UP' };
    const out = await new ModelDetector(client(JSON.stringify([good, bad, unknown, type])), ['HORIZONTAL']).detect(P);
    expect(out).toHaveLength(1);
    expect(out[0].confidence).toBe(1);
  });
  it('returns nothing for malformed output and fails loudly when no provider is configured', async () => {
    expect(await new ModelDetector(client('not json'), ['HORIZONTAL']).detect(P)).toEqual([]);
    expect(await new ModelDetector(client('{}'), ['HORIZONTAL']).detect(P)).toEqual([]);
    await expect(new ModelDetector(new NotConfiguredModelClient(), ['HORIZONTAL']).detect(P)).rejects.toBeInstanceOf(ModelNotConfigured);
  });
});

describe('risk pack assessment', () => {
  const md = '# T\n## 1. Fraud\n### a\n### b\n## 2. Compliance\n### c\nReport within 24 hours.';
  it('counts sections and controls', () => {
    expect(parsePack(md)).toEqual([{ title: '1. Fraud', controls: 2 }, { title: '2. Compliance', controls: 1 }]);
  });
  it('marks a check stated only when a keyword is present', () => {
    const r = assessPack(md, [
      { code: 'X', label: 'x', keywords_any: ['within 24 hours'], citations: [] },
      { code: 'Y', label: 'y', keywords_any: ['acknowledge'], citations: [] },
    ]);
    expect(r.results.map((c) => c.stated)).toEqual([true, false]);
    expect(r.failed.map((c) => c.code)).toEqual(['Y']);
  });
});
