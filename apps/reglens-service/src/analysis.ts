import type { ModelClient } from './detector';
import type { CorpusProvision } from './detector';

type PrecheckFinding = {
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  recommended_action: string;
  rationale: string;
  citations: Array<{ citation_code: string; verbatim_quote: string }>;
};

export type PrecheckResult = {
  summary: string;
  total_conflicts: number;
  high_priority: number;
  confidence_score: number;
  findings: PrecheckFinding[];
};

type CompareGap = {
  gap_id: string;
  description: string;
  divergence_type: string;
  priority: 'high' | 'medium' | 'low';
  harmonisation_recommendation: string;
};

export type CompareResult = {
  label_a: string;
  label_b: string;
  topic: string;
  harmonisation_score: number;
  total_gaps: number;
  gaps: CompareGap[];
  key_friction_points: string[];
  coordination_recommendations: string[];
  executive_summary: string;
};

const norm = (t: string) => t.replace(/\s+/g, ' ').trim();

function safeParseJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

function groundedCitations(
  citations: Array<{ citation_code?: string; verbatim_quote?: string }>,
  provisions: CorpusProvision[],
): Array<{ citation_code: string; verbatim_quote: string }> {
  const byCode = new Map(provisions.map((p) => [p.citation_code, norm(p.text).toLowerCase()]));
  const out: Array<{ citation_code: string; verbatim_quote: string }> = [];
  for (const c of citations ?? []) {
    const code = (c?.citation_code ?? '').trim();
    const quote = (c?.verbatim_quote ?? '').trim();
    if (!code || !quote) continue;
    const text = byCode.get(code);
    if (!text) continue;
    if (!text.includes(norm(quote).toLowerCase())) continue;
    out.push({ citation_code: code, verbatim_quote: norm(quote) });
  }
  return out;
}

function provisionBlock(provisions: CorpusProvision[]): string {
  return provisions.map((p) => `[${p.citation_code} | ${p.instrument_code} | ${p.issuer_code}]\n${norm(p.text)}`).join('\n\n');
}

export async function runPrecheck(
  client: ModelClient,
  draftTitle: string,
  draftText: string,
  provisions: CorpusProvision[],
): Promise<PrecheckResult> {
  const prompt = `You are a regulatory analyst. Compare the DRAFT below against the EXISTING REGULATORY CORPUS. Find conflicts, duplications and accumulation risks. Reply with a JSON object only, no prose. Schema:
{"summary": string, "total_conflicts": number, "high_priority": number, "confidence_score": number 0..1, "findings": [{"title": string, "description": string, "severity": "high"|"medium"|"low", "recommended_action": string, "rationale": string, "citations": [{"citation_code": string, "verbatim_quote": string}]}]}.

DRAFT TITLE: ${draftTitle}
DRAFT TEXT:
${draftText.slice(0, 6000)}

EXISTING CORPUS:
${provisionBlock(provisions)}`;

  const raw = await client.complete(prompt);
  const parsed = safeParseJson(raw) as Record<string, unknown> | null;
  const findingsRaw = Array.isArray(parsed?.findings) ? (parsed!.findings as Array<Record<string, unknown>>) : [];
  const findings: PrecheckFinding[] = findingsRaw.map((f) => {
    const citations = groundedCitations(
      Array.isArray(f.citations) ? (f.citations as Array<{ citation_code?: string; verbatim_quote?: string }>) : [],
      provisions,
    );
    const severity = (['high', 'medium', 'low'] as const).includes(f.severity as 'high' | 'medium' | 'low')
      ? (f.severity as 'high' | 'medium' | 'low')
      : 'medium';
    return {
      title: String(f.title ?? ''),
      description: String(f.description ?? ''),
      severity,
      recommended_action: String(f.recommended_action ?? ''),
      rationale: String(f.rationale ?? ''),
      citations,
    };
  }).filter((f) => f.title.trim() !== '' && f.citations.length > 0);

  const highPriority = findings.filter((f) => f.severity === 'high').length;
  return {
    summary: String(parsed?.summary ?? ''),
    total_conflicts: findings.length,
    high_priority: highPriority,
    confidence_score: Math.min(1, Math.max(0, Number(parsed?.confidence_score) || 0)),
    findings,
  };
}

export async function runCompare(
  client: ModelClient,
  labelA: string,
  labelB: string,
  filterA: Record<string, unknown>,
  filterB: Record<string, unknown>,
  topic: string,
  provisions: CorpusProvision[],
): Promise<CompareResult> {
  const match = (p: CorpusProvision, filter: Record<string, unknown>): boolean => {
    if (!filter || Object.keys(filter).length === 0) return true;
    return Object.entries(filter).every(([k, v]) => {
      if (v === undefined || v === null || v === '') return true;
      const val = String(v).toLowerCase();
      if (k === 'issuer_code' || k === 'regulatory_body') return p.issuer_code.toLowerCase() === val;
      if (k === 'instrument_code') return p.instrument_code.toLowerCase() === val;
      return true;
    });
  };
  const groupA = provisions.filter((p) => match(p, filterA));
  const groupB = provisions.filter((p) => match(p, filterB));

  const prompt = `You are a regulatory analyst. Perform a cross-border / cross-framework gap analysis between Framework A and Framework B on the given topic. Reply with a JSON object only, no prose. Schema:
{"executive_summary": string, "harmonisation_score": number 0..1, "key_friction_points": [string], "coordination_recommendations": [string], "gaps": [{"gap_id": string, "description": string, "divergence_type": string, "priority": "high"|"medium"|"low", "harmonisation_recommendation": string}]}

Framework A: ${labelA}
Framework B: ${labelB}
Topic: ${topic}

FRAMEWORK A PROVISIONS:
${provisionBlock(groupA.length ? groupA : provisions)}

FRAMEWORK B PROVISIONS:
${provisionBlock(groupB.length ? groupB : provisions)}`;

  const raw = await client.complete(prompt);
  const parsed = safeParseJson(raw) as Record<string, unknown> | null;
  const gapsRaw = Array.isArray(parsed?.gaps) ? (parsed!.gaps as Array<Record<string, unknown>>) : [];
  const gaps: CompareGap[] = gapsRaw.map((g, i) => {
    const priority = (['high', 'medium', 'low'] as const).includes(g.priority as 'high' | 'medium' | 'low')
      ? (g.priority as 'high' | 'medium' | 'low')
      : 'medium';
    return {
      gap_id: String(g.gap_id ?? `GAP-${i + 1}`),
      description: String(g.description ?? ''),
      divergence_type: String(g.divergence_type ?? ''),
      priority,
      harmonisation_recommendation: String(g.harmonisation_recommendation ?? ''),
    };
  }).filter((g) => g.description.trim() !== '');

  return {
    label_a: labelA,
    label_b: labelB,
    topic,
    harmonisation_score: Math.min(1, Math.max(0, Number(parsed?.harmonisation_score) || 0)),
    total_gaps: gaps.length,
    gaps,
    key_friction_points: Array.isArray(parsed?.key_friction_points) ? (parsed!.key_friction_points as string[]).map(String) : [],
    coordination_recommendations: Array.isArray(parsed?.coordination_recommendations) ? (parsed!.coordination_recommendations as string[]).map(String) : [],
    executive_summary: String(parsed?.executive_summary ?? ''),
  };
}

