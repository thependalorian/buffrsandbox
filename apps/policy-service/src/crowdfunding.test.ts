import { afterAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { evaluateInvestment, evaluateOffer, evaluateOperator, evaluateP2pLoan, evaluateRound, investorCategory, type CrowdfundingRules } from './crowdfunding';
import type { MicrolendingRules } from './microlending';

// Same numbers as the policy_definitions row `namfisa.crowdfunding.guidelines` (0128); the last test proves they have not drifted.
const RULES: CrowdfundingRules = {
  issuer_cap_nad: 10_000_000, startup_cap_nad: 1_000_000, startup_max_age_months: 60, startup_enhanced_due_diligence_months: 12,
  funding_round_max_days: 60, funding_round_extension_days: 30, offer_document_to_namfisa_hours_min: 48, offer_document_to_investors_days_min: 14,
  cooling_off_hours_min: 48, refund_hours_max: 48, fresh_offer_wait_days: 90, funds_release_business_days_max: 5,
  retail_annual_cap_nad: 100_000, retail_net_worth_pct: 0.1, qualified_net_worth_pct: 0.1, high_net_worth_income_nad: 2_000_000,
  high_net_worth_net_assets_nad: 6_000_000, operator_liquid_months_min: 3, key_person_experience_years_min: 3,
  prohibited_issuer_types: ['PUBLIC_LISTED_COMPANY', 'SUBSIDIARY_OF_LISTED_COMPANY', 'POOR_GOVERNANCE_RECORD', 'STATUTORY_BODY', 'GOVERNMENT_ENTITY', 'ASSOCIATION'],
  citations: {
    ISSUER_INCORPORATED: 'CFG-2025-p10-1', ISSUER_NOT_PROHIBITED: 'CFG-2025-p10-9', START_UP_SUPPORT: 'CFG-2025-p10-2', ISSUER_CAP: 'CFG-2025-p10-3', FUNDING_PERIOD: 'CFG-2025-p15',
    THRESHOLD_DISCLOSED: 'CFG-2025-p16', OFFER_DOCUMENT_TO_NAMFISA: 'CFG-2025-p13-1', OFFER_DOCUMENT_TO_INVESTORS: 'CFG-2025-p13-3', COOLING_OFF: 'CFG-2025-p22',
    SINGLE_INSTRUMENT_AND_PLATFORM: 'CFG-2025-p29', CUSTODIAN_TRUST_ACCOUNT: 'CFG-2025-p43', RISK_ACKNOWLEDGEMENT: 'CFG-2025-p35', OPERATOR_PROHIBITIONS: 'CFG-2025-p28',
    INVESTOR_LIMIT: 'CFG-2025-p11', REFUND_WINDOW: 'CFG-2025-p18', FRESH_OFFER_WAIT: 'CFG-2025-p20', FUNDS_RELEASE: 'CFG-2025-p21',
    OPERATOR_COMPANY: 'CFG-2025-p5', OPERATOR_LIQUID_CAPITAL: 'CFG-2025-p5', OPERATOR_KEY_PERSONNEL: 'CFG-2025-p6',
  },
};

const GOOD_OFFER = {
  issuer_incorporated_in_namibia: true, issuer_type_code: 'PRIVATE_COMPANY', issuer_age_months: 72, raised_last_12_months_nad: 2_000_000, target_amount_nad: 5_000_000,
  funding_days: 60, offer_period_disclosed: true, threshold_disclosed: true, hours_submitted_before_publication: 72, days_available_before_offer_period: 14,
  cooling_off_hours: 48, instruments_in_offering: 1, platforms_hosting_offer: 1, custodian_trust_account_per_round: true, risk_acknowledgement_required: true,
  operator_handles_investor_funds: false, operator_gives_advice: false, operator_promises_return: false,
};
const outcome = (r: { results: Array<{ rule: string; outcome: string }> }, rule: string) => r.results.find((x) => x.rule === rule)?.outcome;

describe('crowdfunding offer', () => {
  it('allows a compliant offer, with a citation on every rule', () => {
    const r = evaluateOffer(GOOD_OFFER, RULES);
    expect(r.decision).toBe('ALLOW');
    expect(r.results.filter((x) => x.outcome === 'PASS')).toHaveLength(r.results.filter((x) => x.outcome !== 'NOT_APPLICABLE').length);
    expect(r.results.every((x) => x.citation.startsWith('CFG-2025-'))).toBe(true);
  });

  it('applies the issuer cap to the total of the twelve months and the new target, with the start-up cap for a young company', () => {
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, target_amount_nad: 8_000_000 }, RULES), 'ISSUER_CAP')).toBe('PASS'); // exactly N$10 million
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, target_amount_nad: 8_000_001 }, RULES), 'ISSUER_CAP')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, target_amount_nad: 8_000_001, no_objection_letter: true }, RULES), 'ISSUER_CAP')).toBe('PASS');
    const startup = { ...GOOD_OFFER, issuer_age_months: 30, raised_last_12_months_nad: 0, target_amount_nad: 1_000_001 };
    expect(outcome(evaluateOffer(startup, RULES), 'ISSUER_CAP')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...startup, issuer_age_months: 61 }, RULES), 'ISSUER_CAP')).toBe('PASS'); // older than five years is not a start-up
  });

  it('needs an accredited incubator for an issuer younger than a year, and no one else', () => {
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, issuer_age_months: 6, raised_last_12_months_nad: 0, target_amount_nad: 500_000, incubator_accredited: false }, RULES), 'START_UP_SUPPORT')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, issuer_age_months: 6, raised_last_12_months_nad: 0, target_amount_nad: 500_000 }, RULES), 'START_UP_SUPPORT')).toBe('NOT_EVALUATED');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, issuer_age_months: 6, raised_last_12_months_nad: 0, target_amount_nad: 500_000, incubator_accredited: true }, RULES), 'START_UP_SUPPORT')).toBe('PASS');
    expect(outcome(evaluateOffer(GOOD_OFFER, RULES), 'START_UP_SUPPORT')).toBe('NOT_APPLICABLE');
  });

  it('refuses prohibited issuers and a foreign company', () => {
    for (const t of ['PUBLIC_LISTED_COMPANY', 'STATUTORY_BODY', 'ASSOCIATION']) expect(outcome(evaluateOffer({ ...GOOD_OFFER, issuer_type_code: t }, RULES), 'ISSUER_NOT_PROHIBITED')).toBe('FAIL');
    expect(evaluateOffer({ ...GOOD_OFFER, issuer_incorporated_in_namibia: false }, RULES).decision).toBe('DENY');
  });

  it('checks the round length, the notice periods and the cooling-off period at their limits', () => {
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, funding_days: 61 }, RULES), 'FUNDING_PERIOD')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, funding_days: 90, extension_approved: true }, RULES), 'FUNDING_PERIOD')).toBe('PASS');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, funding_days: 91, extension_approved: true }, RULES), 'FUNDING_PERIOD')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, hours_submitted_before_publication: 47 }, RULES), 'OFFER_DOCUMENT_TO_NAMFISA')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, days_available_before_offer_period: 13 }, RULES), 'OFFER_DOCUMENT_TO_INVESTORS')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, cooling_off_hours: 24 }, RULES), 'COOLING_OFF')).toBe('FAIL');
  });

  it('forbids the operator from advising, holding investor funds or promising a return, and a second platform or instrument', () => {
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, operator_promises_return: true }, RULES), 'OPERATOR_PROHIBITIONS')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, operator_handles_investor_funds: true }, RULES), 'OPERATOR_PROHIBITIONS')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, platforms_hosting_offer: 2 }, RULES), 'SINGLE_INSTRUMENT_AND_PLATFORM')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, instruments_in_offering: 2 }, RULES), 'SINGLE_INSTRUMENT_AND_PLATFORM')).toBe('FAIL');
    expect(outcome(evaluateOffer({ ...GOOD_OFFER, custodian_trust_account_per_round: false }, RULES), 'CUSTODIAN_TRUST_ACCOUNT')).toBe('FAIL');
  });

  it('never passes what it was not told: a missing fact sends the offer to review', () => {
    const { cooling_off_hours: _omit, ...partial } = GOOD_OFFER;
    const r = evaluateOffer(partial, RULES);
    expect(outcome(r, 'COOLING_OFF')).toBe('NOT_EVALUATED');
    expect(r.decision).toBe('REVIEW');
    expect(evaluateOffer({}, RULES).decision).toBe('REVIEW');
  });
});

describe('investor limits', () => {
  it('limits a retail investor to the lesser of ten percent of net worth and N$100,000 a year', () => {
    const t = { net_worth_nad: 2_000_000, risk_acknowledged: true };
    expect(outcome(evaluateInvestment({ ...t, amount_nad: 100_000 }, RULES), 'INVESTOR_LIMIT')).toBe('PASS');
    expect(outcome(evaluateInvestment({ ...t, amount_nad: 100_001 }, RULES), 'INVESTOR_LIMIT')).toBe('FAIL');
    expect(outcome(evaluateInvestment({ ...t, amount_nad: 60_000, invested_this_year_nad: 50_000 }, RULES), 'INVESTOR_LIMIT')).toBe('FAIL');
    expect(outcome(evaluateInvestment({ net_worth_nad: 300_000, amount_nad: 30_001 }, RULES), 'INVESTOR_LIMIT')).toBe('FAIL'); // ten percent of net worth is the lesser here
  });

  it('gives a high net worth or sophisticated investor ten percent of net worth with no rand cap', () => {
    expect(investorCategory({ annual_income_nad: 2_000_001 }, RULES)).toBe('HIGH_NET_WORTH');
    expect(investorCategory({ net_assets_nad: 6_000_001 }, RULES)).toBe('HIGH_NET_WORTH');
    expect(investorCategory({ annual_income_nad: 2_000_000, net_assets_nad: 6_000_000 }, RULES)).toBe('RETAIL'); // the thresholds are "in excess of"
    expect(investorCategory({ sophisticated: true }, RULES)).toBe('SOPHISTICATED');
    expect(outcome(evaluateInvestment({ net_assets_nad: 7_000_000, net_worth_nad: 7_000_000, amount_nad: 700_000 }, RULES), 'INVESTOR_LIMIT')).toBe('PASS');
    expect(outcome(evaluateInvestment({ net_assets_nad: 7_000_000, net_worth_nad: 7_000_000, amount_nad: 700_001 }, RULES), 'INVESTOR_LIMIT')).toBe('FAIL');
  });

  it('needs the risk acknowledgement signed first', () => {
    expect(evaluateInvestment({ net_worth_nad: 1_000_000, amount_nad: 1_000, risk_acknowledged: false }, RULES).decision).toBe('DENY');
    expect(evaluateInvestment({ net_worth_nad: 1_000_000, amount_nad: 1_000 }, RULES).decision).toBe('REVIEW');
  });
});

describe('round close and operator', () => {
  it('requires refunds within 48 hours of a failed round, and no fresh offer for 90 days', () => {
    const failed = { outcome: 'FAILED_THRESHOLD' as const };
    expect(outcome(evaluateRound({ ...failed, hours_since_withdrawal: 47, refunds_completed: false }, RULES), 'REFUND_WINDOW')).toBe('PASS');
    expect(outcome(evaluateRound({ ...failed, hours_since_withdrawal: 49, refunds_completed: false }, RULES), 'REFUND_WINDOW')).toBe('FAIL');
    expect(outcome(evaluateRound({ ...failed, hours_since_withdrawal: 49, refunds_completed: true }, RULES), 'REFUND_WINDOW')).toBe('PASS');
    expect(outcome(evaluateRound({ ...failed, days_since_withdrawal: 89, new_offer_started: true }, RULES), 'FRESH_OFFER_WAIT')).toBe('FAIL');
    expect(outcome(evaluateRound({ ...failed, days_since_withdrawal: 90, new_offer_started: true }, RULES), 'FRESH_OFFER_WAIT')).toBe('PASS');
  });

  it('requires funds to reach the issuer within five business days of a successful close', () => {
    expect(outcome(evaluateRound({ outcome: 'SUCCESS', business_days_since_close: 5, funds_released: false }, RULES), 'FUNDS_RELEASE')).toBe('PASS');
    expect(outcome(evaluateRound({ outcome: 'SUCCESS', business_days_since_close: 6, funds_released: false }, RULES), 'FUNDS_RELEASE')).toBe('FAIL');
    expect(evaluateRound({}, RULES).decision).toBe('REVIEW');
  });

  it('admits an operator that is a company with three months of liquid capital and qualified, fit people', () => {
    const op = { company_limited_by_shares: true, liquid_assets_nad: 300_000, monthly_operating_expenses_nad: 100_000, key_persons: [{ experience_years: 4, fit_and_proper: true }, { understands_crowdfunding: true, fit_and_proper: true }] };
    expect(evaluateOperator(op, RULES).decision).toBe('ALLOW');
    expect(outcome(evaluateOperator({ ...op, liquid_assets_nad: 299_999 }, RULES), 'OPERATOR_LIQUID_CAPITAL')).toBe('FAIL');
    expect(outcome(evaluateOperator({ ...op, key_persons: [{ experience_years: 2, fit_and_proper: true }] }, RULES), 'OPERATOR_KEY_PERSONNEL')).toBe('FAIL');
    expect(outcome(evaluateOperator({ ...op, key_persons: [{ experience_years: 5 }] }, RULES), 'OPERATOR_KEY_PERSONNEL')).toBe('FAIL');
    expect(outcome(evaluateOperator({ ...op, company_limited_by_shares: false }, RULES), 'OPERATOR_COMPANY')).toBe('FAIL');
  });
});

describe('peer-to-peer lending', () => {
  const ML: MicrolendingRules = {
    loan_amount_max: 100000, term_max_months: 60, five_month_days: 152, finance_charge_cap_5m: 0.3, term_over_5m_prime_multiple: 2, penalty_interest_monthly_max: 0.05,
    penalty_interest_max_months: 3, no_fee_without_transaction: true, early_settlement_pro_rata: true, cooling_off_business_days_min: 3, bureau_notice_business_days: 28, citations: {},
  };
  const loan = { principal: 1000, term_days: 150, finance_charges: { interest: 250, fees: 50, other: 0 }, penalty: { monthly_rate: 0.05, max_months: 1 }, fee_when_no_transaction: false, early_settlement_method: 'PRO_RATA', cooling_off_business_days: 7, bureau_notice_business_days: 28 };
  const cites = { SANDBOX_STATUS_DISCLOSED: 'CFP2PGN-2025-s7-consent', SANDBOX_CONSENT_LETTER: 'CFP2PGN-2025-s7-consent' };

  it('runs the microlending rules and adds the sandbox safeguards', () => {
    expect(evaluateP2pLoan({ ...loan, consent_letter_signed: true, sandbox_status_disclosed: true }, ML, cites).decision).toBe('ALLOW');
    const noLetter = evaluateP2pLoan({ ...loan, consent_letter_signed: false, sandbox_status_disclosed: true }, ML, cites);
    expect(noLetter.decision).toBe('DENY');
    expect(outcome(noLetter, 'SANDBOX_CONSENT_LETTER')).toBe('FAIL');
    const dear = evaluateP2pLoan({ ...loan, finance_charges: { interest: 400, fees: 0, other: 0 }, consent_letter_signed: true, sandbox_status_disclosed: true }, ML, cites);
    expect(dear.decision).toBe('DENY');
    expect(outcome(dear, 'FINANCE_CHARGE_CAP')).toBe('FAIL');
  });
});

describe('configuration', () => {
  afterAll(() => getPool().end());
  it('matches the policy_definitions row, and every citation resolves to a verbatim provision', async () => {
    const pool = getPool();
    const def = (await pool.query(`SELECT rules FROM policy_definitions WHERE policy_name = 'namfisa.crowdfunding.guidelines' AND status = 'ACTIVE' AND deleted_at IS NULL`)).rows[0];
    expect(def.rules).toEqual(RULES);
    const codes = Object.values(RULES.citations);
    const found = (await pool.query(`SELECT citation_code, verbatim_excerpt FROM reglens_provisions WHERE citation_code = ANY($1::text[]) AND deleted_at IS NULL`, [codes])).rows;
    expect(new Set(found.map((f) => f.citation_code))).toEqual(new Set(codes));
    expect(found.every((f) => f.verbatim_excerpt.length > 20)).toBe(true);
    const p2p = (await pool.query(`SELECT rules FROM policy_definitions WHERE policy_name = 'namfisa.p2p.sandbox' AND status = 'ACTIVE'`)).rows[0];
    expect((await pool.query(`SELECT count(*)::int AS n FROM reglens_provisions WHERE citation_code = $1`, [p2p.rules.citations.SANDBOX_CONSENT_LETTER])).rows[0].n).toBe(1);
  });
});
