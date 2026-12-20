/** G-070: absent measures stay null — never coerce missing dates into zero. */

export function averageDays(
  pairs: Array<{ start: string | null | undefined; end: string | null | undefined }>,
): number | null {
  const days: number[] = [];
  for (const p of pairs) {
    if (!p.start || !p.end) continue;
    const d = (new Date(p.end).getTime() - new Date(p.start).getTime()) / 86_400_000;
    if (Number.isFinite(d) && d >= 0) days.push(d);
  }
  if (days.length === 0) return null;
  return Math.round((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10;
}

export function countByState(rows: Array<{ status: string }>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    out[r.status] = (out[r.status] || 0) + 1;
  }
  return out;
}
