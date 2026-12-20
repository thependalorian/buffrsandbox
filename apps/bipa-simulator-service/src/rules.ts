/**
 * Rules of the company registry simulation, free of I/O so they are tested directly. The words that count against good standing and the
 * legal-form words ignored in a name comparison come from type_definition (bipa_entity_status, bipa_annual_return_status, bipa_policy).
 */
export type CheckResult = 'MATCH' | 'NAME_MISMATCH' | 'NOT_FOUND' | 'NOT_IN_GOOD_STANDING';
export type CheckReason = 'NO_SUCH_REGISTRATION' | 'NAME_DIFFERS' | 'STATUS_NOT_IN_BUSINESS' | 'ANNUAL_RETURN_OVERDUE';
export type Standing = { statusGood: boolean; returnGood: boolean };

/** Lower case, punctuation removed, legal-form words dropped, so "Acme (Pty) Ltd" and "ACME" are the same name but "Acme Trading" is not. */
export function normaliseName(name: string, ignored: string[]): string {
  const skip = new Set(ignored.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')));
  return name.toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9]/g, '')).filter((w) => w && !skip.has(w)).join(' ');
}

/** Not found beats everything; a different name beats standing (the caller has the wrong company); otherwise standing decides. Every reason found is listed. */
export function checkOutcome(input: { found: boolean; registeredName?: string; claimedName: string; standing?: Standing; ignored: string[] }): { result: CheckResult; reasons: CheckReason[] } {
  if (!input.found) return { result: 'NOT_FOUND', reasons: ['NO_SUCH_REGISTRATION'] };
  const reasons: CheckReason[] = [];
  const nameOk = normaliseName(input.registeredName ?? '', input.ignored) === normaliseName(input.claimedName, input.ignored);
  if (!nameOk) reasons.push('NAME_DIFFERS');
  if (input.standing && !input.standing.statusGood) reasons.push('STATUS_NOT_IN_BUSINESS');
  if (input.standing && !input.standing.returnGood) reasons.push('ANNUAL_RETURN_OVERDUE');
  return { result: !nameOk ? 'NAME_MISMATCH' : reasons.length ? 'NOT_IN_GOOD_STANDING' : 'MATCH', reasons };
}
