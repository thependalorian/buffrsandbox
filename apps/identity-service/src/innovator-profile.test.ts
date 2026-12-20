import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** G-056: innovator_profile create/update, validation, and tenant isolation. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}` },
);
const fx = new Fixtures(pool, stack);
const ID = 'identity-service';
let orgA: string; let orgB: string;
let owner: TestUser; let member: TestUser; let stranger: TestUser;
const as = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('prof-a');
  orgB = await fx.org('prof-b');
  owner = await fx.user('owner', 'INNOVATOR_USER', orgA, 'OWNER');
  member = await fx.user('member', 'INNOVATOR_USER', orgA, 'MEMBER');
  stranger = await fx.user('stranger', 'INNOVATOR_USER', orgB, 'OWNER');
  for (const u of [owner, member, stranger]) await fx.login(u);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE innovator_profile SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [fx.orgs]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('innovator profile', () => {
  it('OWNER creates an ACTIVE profile; GET returns it; GET org nests it', async () => {
    const missing = await stack.call(ID, 'GET', `/orgs/${orgA}/innovator-profile`, as(owner, orgA));
    expect(missing.status).toBe(404);
    expect(missing.json.error).toBe('innovator_profile_not_found');

    const created = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, {
      ...as(owner, orgA),
      body: {
        legal_form: 'STARTUP',
        country_code: 'na',
        sector: 'payments',
        contact_name: 'Ada',
        contact_email: 'ada@test.invalid',
      },
    });
    expect(created.status, JSON.stringify(created.json)).toBeLessThan(300);
    expect(created.json).toMatchObject({
      org_id: orgA,
      legal_form: 'STARTUP',
      status: 'ACTIVE',
      country_code: 'NA',
      sector: 'payments',
    });

    const got = await stack.call(ID, 'GET', `/orgs/${orgA}/innovator-profile`, as(owner, orgA));
    expect(got.json.id).toBe(created.json.id);

    const org = await stack.call(ID, 'GET', `/orgs/${orgA}`, as(owner, orgA));
    expect(org.json.innovator_profile?.id).toBe(created.json.id);

    const logs = await pool.query(
      `SELECT old_status, new_status, reason FROM innovator_profile_status_log WHERE profile_id = $1 ORDER BY changed_at`,
      [created.json.id],
    );
    expect(logs.rows[0]).toMatchObject({ old_status: null, new_status: 'ACTIVE', reason: 'created' });
  });

  it('rejects invalid legal_form and REGISTERED_COMPANY without registration_number', async () => {
    const bad = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, {
      ...as(owner, orgA),
      body: { legal_form: 'NOT_A_FORM' },
    });
    expect(bad.json.error).toBe('invalid_legal_form');

    const noReg = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, {
      ...as(owner, orgA),
      body: { legal_form: 'REGISTERED_COMPANY' },
    });
    expect(noReg.json.error).toBe('registration_number_required_for_registered_company');
  });

  it('MEMBER cannot write; another org cannot read', async () => {
    const denied = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, {
      ...as(member, orgA),
      body: { legal_form: 'INDIVIDUAL' },
    });
    expect(denied.status).toBe(403);

    const other = await stack.call(ID, 'GET', `/orgs/${orgA}/innovator-profile`, as(stranger, orgB));
    expect(other.status).toBe(403);
    expect(other.json.error).toBe('org_not_in_memberships');
  });

  it('updates an existing profile and accepts REGISTERED_COMPANY with a number', async () => {
    const updated = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, {
      ...as(owner, orgA),
      body: {
        legal_form: 'REGISTERED_COMPANY',
        registration_number: `CC/${randomUUID().slice(0, 8)}`,
        registering_authority: 'BIPA',
        country_code: 'NA',
      },
    });
    expect(updated.status, JSON.stringify(updated.json)).toBeLessThan(300);
    expect(updated.json).toMatchObject({ legal_form: 'REGISTERED_COMPANY', status: 'ACTIVE' });
    expect(updated.json.registration_number).toBeTruthy();
  });

  it('refuses a profile on a non-INNOVATOR organisation', async () => {
    const bankOrg = randomUUID();
    await pool.query(`INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator) VALUES ($1, 'Test bank', $2, 'BANK', 'ACTIVE', false)`, [bankOrg, `test-${fx.runId}-bank`]);
    fx.orgs.push(bankOrg);
    const bankOwner = await fx.user('bank-owner', 'INNOVATOR_USER', bankOrg, 'OWNER');
    await fx.login(bankOwner);
    const r = await stack.call(ID, 'PUT', `/orgs/${bankOrg}/innovator-profile`, { ...as(bankOwner, bankOrg), body: { legal_form: 'STARTUP' } });
    expect(r.json.error).toBe('innovator_profile_only_for_innovator_org');
    const rows = await pool.query(`SELECT 1 FROM innovator_profile WHERE org_id = $1`, [bankOrg]);
    expect(rows.rowCount).toBe(0);
  });

  it('another org cannot write the profile, and the status log holds one created row', async () => {
    const denied = await stack.call(ID, 'PUT', `/orgs/${orgA}/innovator-profile`, { ...as(stranger, orgB), body: { legal_form: 'INDIVIDUAL' } });
    expect(denied.status).toBe(403);
    const logs = await pool.query(`SELECT reason FROM innovator_profile_status_log WHERE org_id = $1`, [orgA]);
    expect(logs.rows.map((r) => r.reason)).toEqual(['created']);
  });

  it('summary by legal form is open to REGULATOR and refused to an innovator', async () => {
    const refused = await stack.call(ID, 'GET', '/innovator-profiles/summary', as(owner, orgA));
    expect(refused.status).toBe(403);
    const reg = await fx.user('regulator', 'REGULATOR', orgA);
    await fx.login(reg);
    await fx.enrolAndVerify(reg);
    const ok = await stack.call(ID, 'GET', '/innovator-profiles/summary', as(reg, orgA));
    expect(ok.status, JSON.stringify(ok.json)).toBe(200);
    const forms = ok.json.by_legal_form.map((r: { legal_form: string }) => r.legal_form);
    expect(forms).toEqual(['INDIVIDUAL', 'STARTUP', 'REGISTERED_COMPANY']);
    const company = ok.json.by_legal_form.find((r: { legal_form: string }) => r.legal_form === 'REGISTERED_COMPANY');
    expect(company.total).toBeGreaterThanOrEqual(1);
  });
});
