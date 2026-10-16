/**
 * The CRAN accreditation process for certification service providers, as CRAN described it in its governance briefing of 14 September
 * 2026: classify, apply, evaluate, decide within a target of 90 business days of a complete application. Numbers and stages are
 * configuration (type_definition cran_accreditation_*); this file holds only the two pure rules around them.
 */

/** Adds business days, skipping Saturdays and Sundays. shortcut: Namibian public holidays are not skipped, so a due date can be a day or two early; add a holiday calendar when CRAN publishes how it counts. */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return d;
}

export type ClassifyInput = {
  supplies_service?: boolean;
  performs_certification_function?: boolean;
  claims_recognised_status?: boolean;
  applicant_origin?: 'NAMIBIA_BASED' | 'FOREIGN';
  unsure?: boolean;
};

export type Classification = {
  result: 'APPLICATION_REQUIRED' | 'NOT_A_CERTIFICATION_SERVICE' | 'WRITE_TO_CRAN' | 'MORE_INFORMATION_NEEDED';
  path: 'NAMIBIA_ACCREDITATION' | 'FOREIGN_RECOGNITION' | null;
  reasons: string[];
  holding_out_warning: boolean;
};

/**
 * The three-question test from the briefing: is the party supplying a service others use to prove reliability or non-repudiation, does
 * it perform a certification function (issue, verify, suspend, revoke or confirm the status of certificates), and is recognised status
 * claimed. Yes to all means the provider must apply: accreditation if Namibian, recognition if foreign. An unsure party may write to CRAN.
 * Claiming recognised status without approval is an offence whatever the answers to the other questions.
 */
export function classify(i: ClassifyInput): Classification {
  const holding = i.claims_recognised_status === true;
  if (i.unsure === true) return { result: 'WRITE_TO_CRAN', path: null, reasons: ['An uncertain party may send written legal and factual representations to CRAN for clarity.'], holding_out_warning: holding };
  const answered = [i.supplies_service, i.performs_certification_function, i.claims_recognised_status].every((v) => typeof v === 'boolean');
  if (!answered || !i.applicant_origin) return { result: 'MORE_INFORMATION_NEEDED', path: null, reasons: ['Answer all three questions and say whether the applicant is Namibian-based or foreign.'], holding_out_warning: holding };
  if (i.supplies_service && i.performs_certification_function && i.claims_recognised_status) {
    return {
      result: 'APPLICATION_REQUIRED',
      path: i.applicant_origin === 'FOREIGN' ? 'FOREIGN_RECOGNITION' : 'NAMIBIA_ACCREDITATION',
      reasons: ['The party supplies a service others rely on, performs a certification function and claims recognised status.'],
      holding_out_warning: false,
    };
  }
  const reasons = [
    !i.supplies_service && 'The party does not supply a service that others use to prove reliability or repudiation.',
    !i.performs_certification_function && 'The service does not issue, verify, suspend, revoke or confirm the status of certificates.',
    !i.claims_recognised_status && 'Recognised status is not claimed.',
  ].filter(Boolean) as string[];
  if (holding) reasons.push('Claiming recognised status, or presenting a provider or product as accredited or approved, without CRAN approval is an offence.');
  return { result: 'NOT_A_CERTIFICATION_SERVICE', path: null, reasons, holding_out_warning: holding };
}
