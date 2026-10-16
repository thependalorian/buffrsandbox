/**
 * Crowdfunding and peer-to-peer lending conduct checks for NAMFISA Regulatory Sandbox for crowdfunding and P2P lending (RegTech, advisory). Pure functions:
 * every threshold and citation comes from the policy_definitions row `namfisa.crowdfunding.guidelines` (0128), never from constants here.
 *
 * Sources (read in full for this build, text under docs/reference/sources):
 *  - NAMFISA Regulatory Sandbox Crowdfunding Guidelines, effective 28 November 2025 ("provision N")
 *  - NAMFISA Regulatory Sandbox Guidance Note, effective 28 November 2025 ("section N")
 * An outcome is never a NAMFISA determination and never a licence.
 */
import { evaluateMicrolending, type MicrolendingRules, type ProductTerms, type RuleResult } from './microlending';

export type CrowdfundingRules = {
  issuer_cap_nad: number;
  startup_cap_nad: number;
  startup_max_age_months: number;
  startup_enhanced_due_diligence_months: number;
  funding_round_max_days: number;
  funding_round_extension_days: number;
  offer_document_to_namfisa_hours_min: number;
  offer_document_to_investors_days_min: number;
  cooling_off_hours_min: number;
  refund_hours_max: number;
  fresh_offer_wait_days: number;
  funds_release_business_days_max: number;
  retail_annual_cap_nad: number;
  retail_net_worth_pct: number;
  qualified_net_worth_pct: number;
  high_net_worth_income_nad: number;
  high_net_worth_net_assets_nad: number;
  operator_liquid_months_min: number;
  key_person_experience_years_min: number;
  prohibited_issuer_types: string[];
  citations: Record<string, string>;
};

export type Decision = 'ALLOW' | 'DENY' | 'REVIEW';
const EPS = 1e-9;
const nad = (x: number) => `N$${x.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const decide = (results: RuleResult[]): Decision =>
  results.some((r) => r.outcome === 'FAIL') ? 'DENY' : results.some((r) => r.outcome === 'NOT_EVALUATED') ? 'REVIEW' : 'ALLOW';

/** One rule: a value that is not supplied is NOT_EVALUATED, never a silent pass. */
function rule(c: Record<string, string>, id: string, ok: boolean | undefined, pass: string, fail: string, missing = `${id} needs more information.`): RuleResult {
  const citation = c[id] || '';
  if (ok === undefined) return { rule: id, outcome: 'NOT_EVALUATED', citation, reason: missing };
  return { rule: id, outcome: ok ? 'PASS' : 'FAIL', citation, reason: ok ? pass : fail };
}
const na = (c: Record<string, string>, id: string, reason: string): RuleResult => ({ rule: id, outcome: 'NOT_APPLICABLE', citation: c[id] || '', reason });
const known = (...v: unknown[]) => v.every((x) => x !== undefined && x !== null);

export type OfferTerms = {
  issuer_incorporated_in_namibia?: boolean;
  issuer_type_code?: string;
  issuer_age_months?: number;
  incubator_accredited?: boolean;
  raised_last_12_months_nad?: number;
  target_amount_nad?: number;
  no_objection_letter?: boolean;
  funding_days?: number;
  extension_approved?: boolean;
  instruments_in_offering?: number;
  platforms_hosting_offer?: number;
  offer_period_disclosed?: boolean;
  threshold_disclosed?: boolean;
  hours_submitted_before_publication?: number;
  days_available_before_offer_period?: number;
  cooling_off_hours?: number;
  custodian_trust_account_per_round?: boolean;
  risk_acknowledgement_required?: boolean;
  operator_handles_investor_funds?: boolean;
  operator_gives_advice?: boolean;
  operator_promises_return?: boolean;
};

/** The offer as the issuer and the platform operator propose to run it. */
export function evaluateOffer(t: OfferTerms, r: CrowdfundingRules) {
  const c = r.citations;
  const results: RuleResult[] = [];
  results.push(rule(c, 'ISSUER_INCORPORATED', t.issuer_incorporated_in_namibia, 'The issuer is a juristic person incorporated in Namibia.', 'Only a juristic person incorporated in Namibia may raise funds through a platform.'));
  results.push(rule(c, 'ISSUER_NOT_PROHIBITED', t.issuer_type_code === undefined ? undefined : !r.prohibited_issuer_types.includes(t.issuer_type_code),
    'The issuer is not of a prohibited type.', `An issuer of type ${t.issuer_type_code} is prohibited from raising funds through a platform.`));
  if (!isNum(t.issuer_age_months)) results.push(rule(c, 'START_UP_SUPPORT', undefined, '', '', 'The issuer age is needed to know whether start-up rules apply.'));
  else if (t.issuer_age_months >= r.startup_enhanced_due_diligence_months) results.push(na(c, 'START_UP_SUPPORT', 'The issuer is older than a year, so the incubator rule for young start-ups does not apply.'));
  else results.push(rule(c, 'START_UP_SUPPORT', t.incubator_accredited, 'The start-up is supported by an accredited incubator or accelerator.', 'A start-up younger than one year needs enhanced due diligence and the support of an accredited incubator or accelerator.'));
  if (known(t.issuer_age_months, t.raised_last_12_months_nad, t.target_amount_nad) && isNum(t.issuer_age_months) && isNum(t.raised_last_12_months_nad) && isNum(t.target_amount_nad)) {
    const startup = t.issuer_age_months < r.startup_max_age_months;
    const cap = startup ? r.startup_cap_nad : r.issuer_cap_nad;
    const total = t.raised_last_12_months_nad + t.target_amount_nad;
    results.push(rule(c, 'ISSUER_CAP', total <= cap + EPS || t.no_objection_letter === true,
      total <= cap + EPS ? `${nad(total)} in twelve months is within the ${startup ? 'start-up' : 'issuer'} cap of ${nad(cap)}.` : `${nad(total)} is above the cap of ${nad(cap)}, allowed by a NAMFISA no-objection letter.`,
      `${nad(total)} raised in twelve months is above the ${startup ? 'start-up' : 'issuer'} cap of ${nad(cap)} and no NAMFISA no-objection letter is held.`));
  } else results.push(rule(c, 'ISSUER_CAP', undefined, '', '', 'Issuer age, funds raised in the last twelve months and the target amount are needed for the cap.'));
  if (!isNum(t.funding_days)) results.push(rule(c, 'FUNDING_PERIOD', undefined, '', '', 'The length of the funding round is needed.'));
  else {
    const max = r.funding_round_max_days + (t.extension_approved ? r.funding_round_extension_days : 0);
    results.push(rule(c, 'FUNDING_PERIOD', t.funding_days <= max, `A funding round of ${t.funding_days} days is within ${max} days.`,
      `A funding round of ${t.funding_days} days is longer than ${max} days${t.extension_approved ? '' : ` (${r.funding_round_max_days}, or ${r.funding_round_max_days + r.funding_round_extension_days} with NAMFISA approval)`}.`));
  }
  results.push(rule(c, 'THRESHOLD_DISCLOSED', known(t.offer_period_disclosed, t.threshold_disclosed) ? t.offer_period_disclosed === true && t.threshold_disclosed === true : undefined,
    'The offering document states the offer period and the success threshold.', 'The offering document must state how long the offer stays open and the threshold amount for a successful offer.'));
  results.push(rule(c, 'OFFER_DOCUMENT_TO_NAMFISA', isNum(t.hours_submitted_before_publication) ? t.hours_submitted_before_publication >= r.offer_document_to_namfisa_hours_min : undefined,
    `The offering document reached NAMFISA ${t.hours_submitted_before_publication} hours before publication.`, `The offering document must reach NAMFISA at least ${r.offer_document_to_namfisa_hours_min} hours before publication.`));
  results.push(rule(c, 'OFFER_DOCUMENT_TO_INVESTORS', isNum(t.days_available_before_offer_period) ? t.days_available_before_offer_period >= r.offer_document_to_investors_days_min : undefined,
    `Investors can read the offering document ${t.days_available_before_offer_period} days before the offer opens.`, `Investors must be able to read the offering document at least ${r.offer_document_to_investors_days_min} days before the offer period starts.`));
  results.push(rule(c, 'COOLING_OFF', isNum(t.cooling_off_hours) ? t.cooling_off_hours >= r.cooling_off_hours_min : undefined,
    `Investors may withdraw for ${t.cooling_off_hours} hours after subscribing.`, `The offer must give investors a cooling-off period of at least ${r.cooling_off_hours_min} hours from subscription.`));
  results.push(rule(c, 'SINGLE_INSTRUMENT_AND_PLATFORM', known(t.instruments_in_offering, t.platforms_hosting_offer) ? (t.instruments_in_offering as number) <= 1 && (t.platforms_hosting_offer as number) <= 1 : undefined,
    'One instrument is offered on one platform.', 'An issuer may issue only one instrument during an offering and may not host the offer on more than one platform at once.'));
  results.push(rule(c, 'CUSTODIAN_TRUST_ACCOUNT', t.custodian_trust_account_per_round, 'A custodian holds the funds of this round in its own trust account.', 'A custodian must hold the funds of each funding round in a separate trust account.'));
  results.push(rule(c, 'RISK_ACKNOWLEDGEMENT', t.risk_acknowledgement_required, 'Each investor signs a risk acknowledgement before the offer is accepted.', 'Each investor must sign a risk acknowledgement before the offer is accepted.'));
  results.push(rule(c, 'OPERATOR_PROHIBITIONS', known(t.operator_handles_investor_funds, t.operator_gives_advice, t.operator_promises_return)
    ? !(t.operator_handles_investor_funds || t.operator_gives_advice || t.operator_promises_return) : undefined,
    'The operator gives no advice, holds no investor funds and promises no return.', 'A platform operator may not give investment advice, handle investor funds, or promise a return or an outcome.'));
  return { results, decision: decide(results) };
}

export type InvestmentTerms = {
  annual_income_nad?: number;
  net_assets_nad?: number;
  net_worth_nad?: number;
  sophisticated?: boolean;
  amount_nad?: number;
  invested_this_year_nad?: number;
  risk_acknowledged?: boolean;
};

export function investorCategory(t: InvestmentTerms, r: CrowdfundingRules): 'HIGH_NET_WORTH' | 'SOPHISTICATED' | 'RETAIL' {
  if ((t.annual_income_nad ?? 0) > r.high_net_worth_income_nad || (t.net_assets_nad ?? 0) > r.high_net_worth_net_assets_nad) return 'HIGH_NET_WORTH';
  return t.sophisticated ? 'SOPHISTICATED' : 'RETAIL';
}

/** One investor's subscription against the limits for their category. */
export function evaluateInvestment(t: InvestmentTerms, r: CrowdfundingRules) {
  const c = r.citations;
  const results: RuleResult[] = [];
  if (!isNum(t.net_worth_nad) || !isNum(t.amount_nad)) {
    results.push(rule(c, 'INVESTOR_LIMIT', undefined, '', '', 'Net worth and the amount to invest are needed for the investor limit.'));
  } else {
    const category = investorCategory(t, r);
    const total = (t.invested_this_year_nad ?? 0) + t.amount_nad;
    const pctLimit = t.net_worth_nad * (category === 'RETAIL' ? r.retail_net_worth_pct : r.qualified_net_worth_pct);
    const limit = category === 'RETAIL' ? Math.min(pctLimit, r.retail_annual_cap_nad) : pctLimit;
    results.push(rule(c, 'INVESTOR_LIMIT', total <= limit + EPS, `${nad(total)} is within the ${category.toLowerCase().replace(/_/g, ' ')} limit of ${nad(limit)}.`,
      `${nad(total)} is above the ${category.toLowerCase().replace(/_/g, ' ')} limit of ${nad(limit)}${category === 'RETAIL' ? ` (the lesser of ${r.retail_net_worth_pct * 100}% of net worth or ${nad(r.retail_annual_cap_nad)} a year)` : ` (${r.qualified_net_worth_pct * 100}% of net worth)`}.`));
  }
  results.push(rule(c, 'RISK_ACKNOWLEDGEMENT', t.risk_acknowledged, 'The investor signed the risk acknowledgement.', 'The investor must sign the risk acknowledgement before the offer is accepted.'));
  return { results, decision: decide(results) };
}

export type RoundTerms = {
  outcome?: 'SUCCESS' | 'FAILED_THRESHOLD';
  hours_since_withdrawal?: number;
  refunds_completed?: boolean;
  business_days_since_close?: number;
  funds_released?: boolean;
  days_since_withdrawal?: number;
  new_offer_started?: boolean;
};

/** What a platform must do after a round closes or is withdrawn. */
export function evaluateRound(t: RoundTerms, r: CrowdfundingRules) {
  const c = r.citations;
  const results: RuleResult[] = [];
  if (t.outcome === 'FAILED_THRESHOLD') {
    results.push(rule(c, 'REFUND_WINDOW', known(t.hours_since_withdrawal, t.refunds_completed) ? t.refunds_completed === true || (t.hours_since_withdrawal as number) <= r.refund_hours_max : undefined,
      t.refunds_completed ? 'All investors were refunded.' : `${t.hours_since_withdrawal} hours since withdrawal: still inside the ${r.refund_hours_max}-hour refund window.`,
      `Investors were not refunded within ${r.refund_hours_max} hours of the withdrawal; the operator owes the refund with interest at the prevailing prime rate for each day of default.`));
    results.push(rule(c, 'FRESH_OFFER_WAIT', known(t.days_since_withdrawal, t.new_offer_started) ? t.new_offer_started !== true || (t.days_since_withdrawal as number) >= r.fresh_offer_wait_days : undefined,
      'No fresh offer has started inside the waiting period.', `A fresh offering started ${t.days_since_withdrawal} days after the withdrawal; it may not start earlier than ${r.fresh_offer_wait_days} days after.`));
    results.push(na(c, 'FUNDS_RELEASE', 'A withdrawn offer releases no funds to the issuer.'));
  } else if (t.outcome === 'SUCCESS') {
    results.push(rule(c, 'FUNDS_RELEASE', known(t.business_days_since_close, t.funds_released) ? t.funds_released === true || (t.business_days_since_close as number) <= r.funds_release_business_days_max : undefined,
      t.funds_released ? 'The funds reached the issuer.' : `${t.business_days_since_close} business days since close: inside the ${r.funds_release_business_days_max}-day window.`,
      `Funds must reach the issuer within ${r.funds_release_business_days_max} business days after the offer closes.`));
    results.push(na(c, 'REFUND_WINDOW', 'A successful offer refunds no one.'));
    results.push(na(c, 'FRESH_OFFER_WAIT', 'The waiting period applies only after a withdrawal.'));
  } else {
    results.push(rule(c, 'REFUND_WINDOW', undefined, '', '', 'Say whether the round succeeded or failed to reach its threshold.'));
  }
  return { results, decision: decide(results) };
}

export type OperatorTerms = {
  company_limited_by_shares?: boolean;
  liquid_assets_nad?: number;
  monthly_operating_expenses_nad?: number;
  key_persons?: Array<{ understands_crowdfunding?: boolean; experience_years?: number; fit_and_proper?: boolean }>;
};

/** Eligibility of a crowdfunding platform operator for the Regulatory Sandbox. */
export function evaluateOperator(t: OperatorTerms, r: CrowdfundingRules) {
  const c = r.citations;
  const results: RuleResult[] = [];
  results.push(rule(c, 'OPERATOR_COMPANY', t.company_limited_by_shares, 'The applicant is a company limited by shares.', 'The applicant must be a company limited by shares.'));
  results.push(rule(c, 'OPERATOR_LIQUID_CAPITAL', known(t.liquid_assets_nad, t.monthly_operating_expenses_nad) ? (t.liquid_assets_nad as number) >= r.operator_liquid_months_min * (t.monthly_operating_expenses_nad as number) - EPS : undefined,
    `Liquid assets of ${nad(t.liquid_assets_nad ?? 0)} cover at least ${r.operator_liquid_months_min} months of operating expenses.`,
    `Liquid assets must cover ${r.operator_liquid_months_min} months of operating expenses (${nad(r.operator_liquid_months_min * (t.monthly_operating_expenses_nad ?? 0))}).`));
  const people = t.key_persons;
  results.push(rule(c, 'OPERATOR_KEY_PERSONNEL', people && people.length > 0
    ? people.every((p) => (p.understands_crowdfunding === true || (p.experience_years ?? 0) >= r.key_person_experience_years_min) && p.fit_and_proper === true) : undefined,
    'Every key person understands crowdfunding or has the experience, and is fit and proper.',
    `Every key person must show an understanding of crowdfunding or ${r.key_person_experience_years_min} years of relevant experience, and meet the fit and proper requirements.`, 'List the key persons to check them.'));
  return { results, decision: decide(results) };
}

export type P2pLoanTerms = ProductTerms & { consent_letter_signed?: boolean; sandbox_status_disclosed?: boolean };

/** A P2P loan is judged by the Microlending Act pack plus the sandbox safeguards of the crowdfunding and P2P Guidance Note (section 7, Stage 3). */
export function evaluateP2pLoan(t: P2pLoanTerms, ml: MicrolendingRules, c: Record<string, string>) {
  const base = evaluateMicrolending(t, ml);
  const results = [
    ...base.results,
    rule(c, 'SANDBOX_STATUS_DISCLOSED', t.sandbox_status_disclosed, 'The borrower was told the product is in a regulatory sandbox test.', 'The borrower must be told, before signing the loan agreement, that the product is in a regulatory sandbox test.'),
    rule(c, 'SANDBOX_CONSENT_LETTER', t.consent_letter_signed, 'The borrower signed the consent letter.', 'The borrower must sign a consent letter to take part in the sandbox test.'),
  ];
  return { results, decision: decide(results) };
}
