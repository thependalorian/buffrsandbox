/** Pure name-matching helpers for sanctions screening (no I/O). */

/** Lower-case, strip punctuation, collapse whitespace. */
export function normaliseName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Match basis: exact normalised name, alias, or all entry tokens present in the screened name. */
export function matchBasis(
  screened: string,
  entry: { normalised_name: string; aliases: string[] },
): 'exact' | 'alias' | 'token_set' | null {
  if (screened === entry.normalised_name) return 'exact';
  if ((entry.aliases || []).map(normaliseName).includes(screened)) return 'alias';
  const screenedTokens = new Set(screened.split(' '));
  const entryTokens = entry.normalised_name.split(' ').filter((t) => t.length > 1);
  if (entryTokens.length >= 2 && entryTokens.every((t) => screenedTokens.has(t))) return 'token_set';
  return null;
}
