import { createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Synthetic parties for the crowdfunding and peer-to-peer lending cohort. Deterministic: the same build always produces the same people,
 * so tests and demos are repeatable. Every record is labelled synthetic. The mix includes the edge cases the rule packs decide on:
 * prohibited issuer types, start-ups near the five-year line, retail investors close to their annual cap, and investors who qualify as
 * sophisticated or high net worth by the thresholds in the Crowdfunding Guidelines.
 */
const FIRST = ['Johannes', 'Maria', 'Petrus', 'Selma', 'Tulonga', 'Ndapewa', 'Gabriel', 'Rauna', 'Andreas', 'Magdalena', 'Elia', 'Hileni', 'Sakeus', 'Penda', 'Kaarina', 'Immanuel', 'Loide', 'Fillemon', 'Anna', 'Josef'];
const LAST = ['Shikongo', 'Nashilongo', 'Hamunyela', 'Nghidinwa', 'Angula', 'Shaanika', 'Iipinge', 'Shipanga', 'Amutenya', 'Haufiku', 'Nambala', 'Kandjii', 'Tjivikua', 'Beukes', 'Gaoseb', 'Mbumba'];
const REGIONS = ['Khomas', 'Erongo', 'Oshana', 'Ohangwena', 'Omusati', 'Kavango East', 'Zambezi', 'Hardap', 'Karas', 'Otjozondjupa'];
const SECTORS = ['Agri-processing', 'Solar installation', 'Tourism lodge', 'Fabrication workshop', 'Food manufacturing', 'Logistics', 'Retail', 'Education technology', 'Fishing', 'Construction'];

const h = (s: string) => createHash('sha256').update(s).digest().readUInt32BE(0);
const pick = <T,>(a: T[], key: string): T => a[h(key) % a.length];
const person = (k: string) => `${pick(FIRST, k + 'f')} ${pick(LAST, k + 'l')}`;
const money = (min: number, max: number, k: string) => Math.round(min + ((h(k) % 1000) / 1000) * (max - min));

type Party = { type: string; ref: string; name: string; segment: string; meta: Record<string, unknown> };

export function crowdfundingParties(): Party[] {
  const out: Party[] = [];
  const issuerTypes = ['PRIVATE_COMPANY', 'PRIVATE_COMPANY', 'PRIVATE_COMPANY', 'CLOSE_CORPORATION', 'PUBLIC_LISTED_COMPANY', 'STATUTORY_BODY', 'ASSOCIATION'];
  for (let i = 1; i <= 30; i++) {
    const k = `issuer-${i}`;
    const type = issuerTypes[i % issuerTypes.length];
    const age = i % 5 === 0 ? 58 + (i % 4) : 6 + (h(k) % 120);
    out.push({
      type: 'ISSUER', ref: `cf-issuer-${i}`, name: `${pick(SECTORS, k)} ${pick(LAST, k)} (Pty) Ltd`, segment: 'issuer',
      meta: { issuer_type_code: type, issuer_incorporated_in_namibia: i % 11 !== 0, issuer_age_months: age, incubator_accredited: i % 3 === 0, target_amount_nad: money(250_000, 11_000_000, k), region: pick(REGIONS, k + 'r'), sector: pick(SECTORS, k), synthetic: true },
    });
  }
  for (let i = 1; i <= 120; i++) {
    const k = `retail-${i}`;
    const net = money(40_000, 900_000, k);
    out.push({ type: 'RETAIL_INVESTOR', ref: `cf-retail-${i}`, name: person(k), segment: 'retail_investor', meta: { net_worth_nad: net, annual_income_nad: money(60_000, 400_000, k + 'i'), invested_this_year_nad: i % 7 === 0 ? Math.min(100_000, Math.round(net * 0.1)) - 500 : money(0, 20_000, k + 'v'), region: pick(REGIONS, k + 'r'), synthetic: true } });
  }
  for (let i = 1; i <= 40; i++) {
    const k = `soph-${i}`;
    out.push({ type: 'SOPHISTICATED_INVESTOR', ref: `cf-soph-${i}`, name: person(k), segment: 'sophisticated_investor', meta: { net_worth_nad: money(2_000_000, 9_000_000, k), annual_income_nad: money(600_000, 1_900_000, k + 'i'), sophisticated: true, invested_this_year_nad: money(0, 200_000, k + 'v'), region: pick(REGIONS, k + 'r'), synthetic: true } });
  }
  for (let i = 1; i <= 20; i++) {
    const k = `hnw-${i}`;
    out.push({ type: 'HIGH_NET_WORTH_INVESTOR', ref: `cf-hnw-${i}`, name: person(k), segment: 'high_net_worth_investor', meta: { net_assets_nad: money(6_000_000, 30_000_000, k), annual_income_nad: money(2_000_000, 8_000_000, k + 'i'), invested_this_year_nad: money(0, 800_000, k + 'v'), region: pick(REGIONS, k + 'r'), synthetic: true } });
  }
  for (let i = 1; i <= 4; i++) {
    const k = `op-${i}`;
    const expenses = money(40_000, 120_000, k);
    out.push({ type: 'CROWDFUNDING_OPERATOR', ref: `cf-operator-${i}`, name: `${pick(LAST, k)} Crowd (Pty) Ltd`, segment: 'platform_operator', meta: { company_limited_by_shares: true, monthly_operating_expenses_nad: expenses, liquid_assets_nad: i === 4 ? expenses * 2 : expenses * (3 + i), key_persons: [{ understands_crowdfunding: true, experience_years: 3 + i, fit_and_proper: true }, { understands_crowdfunding: i !== 3, experience_years: i === 2 ? 1 : 5, fit_and_proper: true }], synthetic: true } });
  }
  for (let i = 1; i <= 40; i++) {
    const k = `bor-${i}`;
    out.push({ type: 'P2P_BORROWER', ref: `p2p-borrower-${i}`, name: person(k), segment: 'p2p_borrower', meta: { monthly_income_nad: money(4_000, 38_000, k), employment_type_code: pick(['SALARIED', 'SELF_EMPLOYED', 'INFORMAL'], k + 'e'), requested_amount_nad: money(2_000, 60_000, k + 'a'), region: pick(REGIONS, k + 'r'), consent_letter_signed: i % 9 !== 0, synthetic: true } });
  }
  for (let i = 1; i <= 40; i++) {
    const k = `len-${i}`;
    out.push({ type: 'P2P_LENDER', ref: `p2p-lender-${i}`, name: person(k), segment: 'p2p_lender', meta: { available_to_lend_nad: money(5_000, 250_000, k), risk_appetite: pick(['LOW', 'MEDIUM', 'HIGH'], k + 'x'), region: pick(REGIONS, k + 'r'), synthetic: true } });
  }
  return out;
}

/** Inserts the parties that are not there yet (by external reference), in one statement. Returns how many were added. */
export async function seedCrowdfundingParties(): Promise<number> {
  const parties = crowdfundingParties();
  const r = await getPool().query(
    `INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name, segment, metadata)
     SELECT gen_random_uuid(), $1, t, 'CFP2P', ref, name, seg, meta
     FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::jsonb[]) AS x(t, ref, name, seg, meta)
     ON CONFLICT (org_id, institution_code, external_ref) WHERE deleted_at IS NULL DO NOTHING`,
    [PLATFORM_OPERATOR_ORG_ID, parties.map((p) => p.type), parties.map((p) => p.ref), parties.map((p) => p.name), parties.map((p) => p.segment), parties.map((p) => JSON.stringify(p.meta))],
  );
  return r.rowCount ?? 0;
}
