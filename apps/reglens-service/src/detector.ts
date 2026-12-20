/**
 * RegLens detector (G-008). Pure functions, no database and no network. Two detectors share one contract:
 * a deterministic rule baseline, and a model detector behind a ModelClient adapter. Detectors only propose
 * findings; every proposal is DETECTED and still passes the corpus citation check and a named human reviewer.
 */

export type CorpusProvision = { citation_code: string; instrument_code: string; issuer_code: string; text: string };
export type DetectionRule = { code: string; label: string; finding_type_code: string; keywords_all: string[]; min_instruments: number };
export type ProposedFinding = {
  finding_type_code: string;
  title: string;
  summary: string;
  confidence: number;
  citations: Array<{ citation_code: string; verbatim_quote: string }>;
  rule_code?: string;
};

const norm = (t: string) => t.replace(/\s+/g, ' ').trim();
const MEASURE = /(\d[\d ]*(?:\.\d+)?)\s?(percent|%|business days|working days|days|hours|months|years|minutes)/gi;
const AMOUNT = /N\$\s?\d[\d ]*(?:\.\d+)?(?:\s(?:million|billion))?/gi;

/** A quote that is an exact leading slice of the provision, cut at a word boundary. */
export function quoteOf(text: string, max = 160): string {
  const t = norm(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).trim();
}

/** Numbers with a unit or a dollar amount, as written in the provision. */
export function measuresIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(MEASURE)) out.add(norm(m[0]).toLowerCase());
  for (const m of text.matchAll(AMOUNT)) out.add(norm(m[0]));
  return [...out];
}

export interface Detector {
  readonly name: string;
  detect(provisions: CorpusProvision[]): Promise<ProposedFinding[]>;
}

/** Deterministic baseline: a rule fires when provisions from at least min_instruments instruments contain every keyword. */
export class RuleBasedDetector implements Detector {
  readonly name = 'rules';
  constructor(private readonly rules: DetectionRule[]) {}

  async detect(provisions: CorpusProvision[]): Promise<ProposedFinding[]> {
    const found: ProposedFinding[] = [];
    for (const rule of this.rules) {
      const hits = provisions.filter((p) => rule.keywords_all.every((k) => p.text.toLowerCase().includes(k.toLowerCase())));
      const instruments = new Set(hits.map((h) => h.instrument_code));
      if (instruments.size < rule.min_instruments) continue;
      // One citation per instrument keeps the finding readable: the first matching provision in citation order.
      const byInstrument = new Map<string, CorpusProvision>();
      for (const h of [...hits].sort((a, b) => a.citation_code.localeCompare(b.citation_code))) if (!byInstrument.has(h.instrument_code)) byInstrument.set(h.instrument_code, h);
      const picked = [...byInstrument.values()];
      const measures = picked.map((p) => measuresIn(p.text).join(', ') || 'no stated figure');
      const differ = new Set(measures).size > 1;
      const issuers = new Set(picked.map((p) => p.issuer_code));
      found.push({
        finding_type_code: rule.finding_type_code,
        rule_code: rule.code,
        title: `${rule.label}: ${picked.map((p) => p.instrument_code).join(', ')}`,
        summary: `${picked.length} instruments from ${issuers.size} issuer(s) state this duty. ${differ ? 'The stated figures differ: ' : 'The stated figures agree: '}${picked.map((p, i) => `${p.instrument_code} (${measures[i]})`).join('; ')}. A reviewer decides whether this is intended layering or sludge.`,
        confidence: differ ? 0.6 : 0.4,
        citations: picked.map((p) => ({ citation_code: p.citation_code, verbatim_quote: quoteOf(p.text) })),
      });
    }
    return found;
  }
}

/** The one call a model provider must satisfy. No provider is configured in this repository. */
export interface ModelClient {
  complete(prompt: string): Promise<string>;
}

export class ModelNotConfigured extends Error {
  constructor() { super('model_provider_not_configured'); }
}
export class NotConfiguredModelClient implements ModelClient {
  async complete(): Promise<string> { throw new ModelNotConfigured(); }
}

function buildPrompt(provisions: CorpusProvision[]): string {
  const sources = provisions.map((p) => `[SOURCE ${p.citation_code} | ${p.instrument_code}]\n${norm(p.text)}`).join('\n\n');
  return `Find overlapping, duplicated or conflicting obligations across the sources. Reply with a JSON array only. Each item: {"finding_type_code": "HORIZONTAL"|"VERTICAL"|"GAP", "title": string, "summary": string, "confidence": number 0..1, "citations": [{"citation_code": string, "verbatim_quote": string}]}. Quote exactly from the sources.\n\n${sources}`;
}

/** Mechanical check shared by the model path: every citation names a supplied provision and quotes it exactly. */
export function citationsAreGrounded(f: ProposedFinding, provisions: CorpusProvision[]): boolean {
  if (f.citations.length === 0) return false;
  const byCode = new Map(provisions.map((p) => [p.citation_code, norm(p.text).toLowerCase()]));
  return f.citations.every((c) => {
    const t = byCode.get(c.citation_code);
    return !!t && !!c.verbatim_quote && t.includes(norm(c.verbatim_quote).toLowerCase());
  });
}

/** Model detector: findings whose citations are not grounded in the supplied provisions are dropped, never repaired. */
export class ModelDetector implements Detector {
  readonly name = 'model';
  constructor(private readonly client: ModelClient, private readonly types: string[]) {}

  async detect(provisions: CorpusProvision[]): Promise<ProposedFinding[]> {
    const raw = await this.client.complete(buildPrompt(provisions));
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((f): f is ProposedFinding => !!f && typeof f.title === 'string' && Array.isArray(f.citations) && this.types.includes(f.finding_type_code))
      .map((f) => ({ ...f, summary: String(f.summary ?? ''), confidence: Math.min(1, Math.max(0, Number(f.confidence) || 0)) }))
      .filter((f) => citationsAreGrounded(f, provisions));
  }
}
