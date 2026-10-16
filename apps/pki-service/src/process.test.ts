import { describe, expect, it } from 'vitest';
import { addBusinessDays, classify } from './process';

describe('addBusinessDays', () => {
  it('skips weekends', () => {
    expect(addBusinessDays(new Date('2026-10-16T00:00:00Z'), 1).toISOString().slice(0, 10)).toBe('2026-10-19'); // Friday to Monday
    expect(addBusinessDays(new Date('2026-10-12T00:00:00Z'), 5).toISOString().slice(0, 10)).toBe('2026-10-19');
    expect(addBusinessDays(new Date('2026-10-12T00:00:00Z'), 0).toISOString().slice(0, 10)).toBe('2026-10-12');
  });
  it('puts 90 business days about eighteen weeks out', () => {
    expect(addBusinessDays(new Date('2026-10-12T00:00:00Z'), 90).toISOString().slice(0, 10)).toBe('2027-02-15');
  });
});

describe('classify', () => {
  const yes = { supplies_service: true, performs_certification_function: true, claims_recognised_status: true };
  it('sends a Namibian provider to accreditation and a foreign one to recognition', () => {
    expect(classify({ ...yes, applicant_origin: 'NAMIBIA_BASED' })).toMatchObject({ result: 'APPLICATION_REQUIRED', path: 'NAMIBIA_ACCREDITATION' });
    expect(classify({ ...yes, applicant_origin: 'FOREIGN' })).toMatchObject({ result: 'APPLICATION_REQUIRED', path: 'FOREIGN_RECOGNITION' });
  });
  it('does not require an application when a question is answered no, but warns about claiming recognised status', () => {
    const r = classify({ ...yes, performs_certification_function: false, applicant_origin: 'NAMIBIA_BASED' });
    expect(r.result).toBe('NOT_A_CERTIFICATION_SERVICE');
    expect(r.holding_out_warning).toBe(true);
    expect(r.reasons.join(' ')).toMatch(/offence/);
    expect(classify({ supplies_service: true, performs_certification_function: false, claims_recognised_status: false, applicant_origin: 'NAMIBIA_BASED' }).holding_out_warning).toBe(false);
  });
  it('asks for what is missing, and points an unsure party to CRAN', () => {
    expect(classify({ supplies_service: true }).result).toBe('MORE_INFORMATION_NEEDED');
    expect(classify({ ...yes }).result).toBe('MORE_INFORMATION_NEEDED');
    expect(classify({ unsure: true }).result).toBe('WRITE_TO_CRAN');
  });
});
