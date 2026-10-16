import { afterAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { crowdfundingParties, seedCrowdfundingParties } from './crowdfunding-seed';

afterAll(async () => {
  await getPool().end();
});

describe('synthetic crowdfunding and P2P parties', () => {
  const parties = crowdfundingParties();
  const of = (t: string) => parties.filter((p) => p.type === t);

  it('is deterministic and labelled synthetic', () => {
    expect(JSON.stringify(crowdfundingParties())).toBe(JSON.stringify(parties));
    expect(parties.every((p) => p.meta.synthetic === true)).toBe(true);
    expect(new Set(parties.map((p) => p.ref)).size).toBe(parties.length);
  });

  it('covers every party type with enough volume', () => {
    expect(of('ISSUER')).toHaveLength(30);
    expect(of('RETAIL_INVESTOR')).toHaveLength(120);
    expect(of('SOPHISTICATED_INVESTOR')).toHaveLength(40);
    expect(of('HIGH_NET_WORTH_INVESTOR')).toHaveLength(20);
    expect(of('CROWDFUNDING_OPERATOR')).toHaveLength(4);
    expect(of('P2P_BORROWER')).toHaveLength(40);
    expect(of('P2P_LENDER')).toHaveLength(40);
  });

  it('includes the edge cases the rule packs decide on', () => {
    const issuers = of('ISSUER').map((p) => p.meta);
    expect(issuers.some((m) => ['PUBLIC_LISTED_COMPANY', 'STATUTORY_BODY', 'ASSOCIATION'].includes(String(m.issuer_type_code)))).toBe(true);
    expect(issuers.some((m) => Number(m.issuer_age_months) < 60)).toBe(true);
    expect(issuers.some((m) => Number(m.issuer_age_months) >= 60)).toBe(true);
    expect(issuers.some((m) => m.issuer_incorporated_in_namibia === false)).toBe(true);
    expect(of('HIGH_NET_WORTH_INVESTOR').every((p) => Number(p.meta.annual_income_nad) >= 2_000_000 || Number(p.meta.net_assets_nad) >= 6_000_000)).toBe(true);
    expect(of('SOPHISTICATED_INVESTOR').every((p) => Number(p.meta.annual_income_nad) < 2_000_000)).toBe(true);
    expect(of('CROWDFUNDING_OPERATOR').some((p) => Number(p.meta.liquid_assets_nad) < 3 * Number(p.meta.monthly_operating_expenses_nad))).toBe(true);
  });

  it('seeds once and is idempotent', async () => {
    await seedCrowdfundingParties();
    expect(await seedCrowdfundingParties()).toBe(0);
    const n = (await getPool().query(`SELECT count(*)::int AS n FROM synthetic_parties WHERE institution_code = 'CFP2P' AND deleted_at IS NULL`)).rows[0].n;
    expect(n).toBe(parties.length);
  });
});
