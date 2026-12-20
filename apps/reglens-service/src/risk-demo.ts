/**
 * Risk-demo runner logic (national-simulation scenarios `<CODE>-RISK-DEMO`). Pure: reads a BIAN risk pack
 * and checks it against configured supervisory-reporting checks. Nothing here publishes; the caller records the
 * result as a finding that waits for a named human.
 */

export type RiskCheck = { code: string; label: string; keywords_any: string[]; citations: string[] };
export type PackSection = { title: string; controls: number };
type CheckResult = { code: string; label: string; stated: boolean; matched_keyword: string | null };
export type PackAssessment = { sections: PackSection[]; results: CheckResult[]; failed: CheckResult[] };

/** Sections are `## ` headings; controls are the `### ` headings under them. */
export function parsePack(md: string): PackSection[] {
  const sections: PackSection[] = [];
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) sections.push({ title: line.slice(3).trim(), controls: 0 });
    else if (line.startsWith('### ') && sections.length > 0) sections[sections.length - 1].controls += 1;
  }
  return sections;
}

export function assessPack(md: string, checks: RiskCheck[]): PackAssessment {
  const lower = md.toLowerCase();
  const results = checks.map((c): CheckResult => {
    const hit = c.keywords_any.find((k) => lower.includes(k.toLowerCase())) ?? null;
    return { code: c.code, label: c.label, stated: hit !== null, matched_keyword: hit };
  });
  return { sections: parsePack(md), results, failed: results.filter((r) => !r.stated) };
}
