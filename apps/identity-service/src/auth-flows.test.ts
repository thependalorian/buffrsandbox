import { spawn, type ChildProcess } from 'node:child_process';
import { createConnection } from 'node:net';
import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { totpCode, totpStep } from '@buffrsandbox/auth';

/**
 * End to end authentication, MFA and route-classification checks (gaps G-017 and G-021).
 * Starts the identity, audit, notification, observation-deck, RegLens, key-management, lifecycle and
 * regulator-workflow services with header trust off, creates real users in the dev database, and
 * drives them through login, enrolment, verification, lockout, replay, step-up expiry and role gates.
 * Test users, organisations and sessions are soft deleted afterwards.
 */
// Tests run with the package directory as the working directory (npm test, turbo).
const ROOT = join(process.cwd(), '../..');
const SERVICES: Array<[string, number]> = [
  ['identity-service', 3001], ['audit-service', 3012], ['notification-service', 3013],
  ['observation-deck-service', 3007], ['reglens-service', 3021], ['key-management-service', 3050],
  ['sandbox-lifecycle-service', 3006], ['regulator-workflow-service', 3003], ['workspace-service', 3010],
];
const P = Object.fromEntries(SERVICES) as Record<string, number>;
const MFA_KEY = randomBytes(32).toString('base64');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const NIL = '00000000-0000-4000-8000-000000000000';
const children: ChildProcess[] = [];
const runId = randomBytes(4).toString('hex');
const pool = getPool();
const createdUsers: string[] = [];
const createdOrgs: string[] = [];

type Res = { status: number; json: any };
async function call(service: string, method: string, path: string, opts: { token?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Res> {
  const res = await fetch(`http://127.0.0.1:${P[service]}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...(opts.headers ?? {}) },
    body: method === 'GET' ? undefined : JSON.stringify(opts.body ?? {}),
  });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json };
}

function portBusy(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const s = createConnection({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}

function hash(pw: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

type TestUser = { id: string; email: string; password: string; token: string; secret?: string };
async function makeUser(tag: string, role: string, org: string, memberRole = 'MEMBER'): Promise<TestUser> {
  const id = randomUUID();
  const email = `authflow-${runId}-${tag}@test.invalid`;
  const password = `pw-${randomBytes(12).toString('hex')}`;
  await pool.query(`INSERT INTO users (id, email, display_name, role, password_hash) VALUES ($1, $2, $3, $4, $5)`, [id, email, `Auth flow ${tag}`, role, hash(password)]);
  await pool.query(`INSERT INTO organization_members (org_id, user_id, member_role) VALUES ($1, $2, $3)`, [org, id, memberRole]);
  createdUsers.push(id);
  return { id, email, password, token: '' };
}
async function login(u: TestUser): Promise<Res> {
  const r = await call('identity-service', 'POST', '/sessions', { body: { email: u.email, password: u.password } });
  if (r.status === 201 || r.status === 200) u.token = r.json.token;
  return r;
}
async function makeOrg(tag: string): Promise<string> {
  const id = randomUUID();
  await pool.query(`INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator) VALUES ($1, $2, $3, 'INNOVATOR', 'ACTIVE', false)`, [id, `Auth flow ${tag}`, `authflow-${runId}-${tag}`]);
  await pool.query(`INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason) VALUES ($1, $2, NULL, 'ACTIVE', 'test')`, [randomUUID(), id]);
  createdOrgs.push(id);
  return id;
}
/** Enrol and verify a TOTP factor for the user. Leaves the session MFA-verified. */
async function enrolAndVerify(u: TestUser): Promise<void> {
  const e = await call('identity-service', 'POST', '/mfa/enroll', { token: u.token });
  expect(e.status).toBeLessThan(300);
  u.secret = e.json.secret;
  const v = await call('identity-service', 'POST', '/mfa/verify', { token: u.token, body: { code: totpCode(u.secret!, totpStep(Date.now())) } });
  expect(v.status).toBeLessThan(300);
}
const nextCode = (u: TestUser, ahead: number) => totpCode(u.secret!, totpStep(Date.now()) + ahead);
const freshMfa = (u: TestUser) => pool.query(`UPDATE sessions SET mfa_verified_at = now() WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [u.token]);
const ageMfa = (u: TestUser) => pool.query(`UPDATE sessions SET mfa_verified_at = now() - interval '45 minutes' WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [u.token]);

let admin: TestUser; let regulator: TestUser; let innovator: TestUser; let owner: TestUser; let plainMember: TestUser;
let otherOrg: string; let ownOrg: string;

beforeAll(async () => {
  for (const [name, port] of SERVICES) {
    if (await portBusy(port)) throw new Error(`port ${port} (${name}) is already in use; stop it and re-run`);
  }
  for (const [name] of SERVICES) {
    const env = { ...process.env, MFA_ENCRYPTION_KEY: MFA_KEY, SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN, UPSTREAM_IDENTITY: `http://127.0.0.1:${P['identity-service']}`, UPSTREAM_WORKSPACES: `http://127.0.0.1:${P['workspace-service']}` } as Record<string, string | undefined>;
    delete env.SANDBOX_ALLOW_HEADER_TRUST;
    delete env.NODE_ENV;
    children.push(spawn('npx', ['tsx', 'src/main.ts'], { cwd: join(ROOT, 'apps', name), env: env as NodeJS.ProcessEnv, stdio: 'ignore' }));
  }
  for (const [, port] of SERVICES) {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) {
      up = await fetch(`http://127.0.0.1:${port}/health`).then(() => true, () => false);
      if (!up) await new Promise((r) => setTimeout(r, 1000));
    }
    if (!up) throw new Error(`service on port ${port} did not start`);
  }
  otherOrg = await makeOrg('other');
  ownOrg = await makeOrg('own');
  admin = await makeUser('admin', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  regulator = await makeUser('regulator', 'REGULATOR', PLATFORM_OPERATOR_ORG_ID);
  innovator = await makeUser('innovator', 'INNOVATOR_USER', ownOrg, 'OWNER');
  owner = innovator;
  plainMember = await makeUser('member', 'INNOVATOR_USER', ownOrg, 'MEMBER');
}, 240_000);

afterAll(async () => {
  for (const c of children) c.kill();
  await Promise.all(SERVICES.map(async ([, port]) => {
    const { execFileSync } = await import('node:child_process');
    try { execFileSync('sh', ['-c', `lsof -ti tcp:${port} -sTCP:LISTEN | xargs kill 2>/dev/null; true`]); } catch { /* port already free */ }
  }));
  await pool.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = ANY($1::uuid[]) AND revoked_at IS NULL`, [createdUsers]);
  await pool.query(`UPDATE user_mfa_factors SET deleted_at = now(), status = 'REVOKED' WHERE user_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [createdUsers]);
  await pool.query(`UPDATE organization_members SET deleted_at = now() WHERE user_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [createdUsers]);
  await pool.query(`UPDATE api_keys SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [createdOrgs]);
  await pool.query(`UPDATE users SET deleted_at = now() WHERE (id = ANY($1::uuid[]) OR email LIKE $2) AND deleted_at IS NULL`, [createdUsers, `authflow-${runId}-%@test.invalid`]);
  await pool.query(`UPDATE organizations SET deleted_at = now() WHERE (org_id = ANY($1::uuid[]) OR slug LIKE $2) AND deleted_at IS NULL`, [createdOrgs, `authflow-${runId}-%`]);
  await pool.end();
}, 60_000);

describe('MFA enforcement for privileged roles (G-017)', () => {
  const probes: Array<[string, string, string, unknown?]> = [
    ['identity-service', 'GET', '/orgs'],
    ['identity-service', 'POST', '/orgs', { name: 'x', slug: 'x', org_type: 'INNOVATOR' }],
    ['identity-service', 'GET', '/api-keys'],
    ['identity-service', 'POST', '/break-glass', { org_id: NIL, reason: 'x' }],
    ['audit-service', 'GET', '/events'],
    ['notification-service', 'POST', '/send', {}],
    ['observation-deck-service', 'GET', '/deck'],
    ['reglens-service', 'POST', '/runs', { query_text: 'x' }],
    ['reglens-service', 'POST', `/findings/${NIL}/hitl`, { action: 'APPROVE' }],
    ['key-management-service', 'GET', '/keys'],
    ['key-management-service', 'POST', '/keys', { purpose_code: 'x' }],
    ['sandbox-lifecycle-service', 'GET', '/applications'],
    ['sandbox-lifecycle-service', 'POST', `/exit-certificates/${NIL}/issue`],
    ['sandbox-lifecycle-service', 'POST', `/evidence-packs/${NIL}/hitl-approve`],
    ['regulator-workflow-service', 'POST', '/directives', {}],
  ];

  it('logging in as a privileged role returns a pending session, not access', async () => {
    const a = await login(admin);
    const r = await login(regulator);
    for (const res of [a, r]) {
      expect(res.json.mfa_required).toBe(true);
      expect(res.json.mfa_enrolled).toBe(false);
    }
  });

  it('a pending session is refused on platform, regulator, admin, RegLens, audit and key routes', async () => {
    for (const u of [admin, regulator]) {
      for (const [svc, method, path, body] of probes) {
        const r = await call(svc, method, path, { token: u.token, body });
        expect(r.status, `${method} ${svc}${path} as ${u.email}`).toBe(401);
      }
    }
  });

  it('the enrolment session reaches only the MFA routes', async () => {
    const me = await call('identity-service', 'GET', '/me', { token: admin.token });
    expect(me.status).toBe(200);
    expect(me.json.mfa).toMatchObject({ required: true, enrolled: false, verified_at: null });
    const e = await call('identity-service', 'POST', '/mfa/enroll', { token: admin.token });
    expect(e.status).toBeLessThan(300);
    expect(e.json.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(e.json.otpauth_uri).toContain('otpauth://totp/');
    admin.secret = e.json.secret;
  });

  it('a wrong code is refused and the session stays pending', async () => {
    const farStep = totpStep(Date.now()) + 10;
    const bad = await call('identity-service', 'POST', '/mfa/verify', { token: admin.token, body: { code: totpCode(admin.secret!, farStep) } });
    expect(bad.status).toBe(401);
    expect((await call('identity-service', 'GET', '/orgs', { token: admin.token })).status).toBe(401);
  });

  it('a correct code activates the factor and opens the session', async () => {
    const ok = await call('identity-service', 'POST', '/mfa/verify', { token: admin.token, body: { code: totpCode(admin.secret!, totpStep(Date.now())) } });
    expect(ok.status).toBeLessThan(300);
    expect(ok.json.factor_status).toBe('ACTIVE');
    expect((await call('identity-service', 'GET', '/orgs', { token: admin.token })).status).toBe(200);
    expect((await call('audit-service', 'GET', '/events', { token: admin.token })).status).toBe(200);
  });

  it('a used code cannot be replayed', async () => {
    // Replay the code of the step that was accepted, read back from the factor: the wall clock may have moved to the next 30-second step since.
    const used = (await pool.query(`SELECT last_used_step FROM user_mfa_factors WHERE user_id = $1 AND deleted_at IS NULL`, [admin.id])).rows[0].last_used_step;
    const replay = await call('identity-service', 'POST', '/mfa/verify', { token: admin.token, body: { code: totpCode(admin.secret!, Number(used)) } });
    expect(replay.status).toBe(401);
  });

  it('a second session for the same user is pending again until it verifies', async () => {
    const second: TestUser = { ...admin, token: '' };
    await login(second);
    expect((await call('identity-service', 'GET', '/orgs', { token: second.token })).status).toBe(401);
  });

  it('repeated wrong codes lock the factor', async () => {
    await login(regulator);
    await enrolAndVerify(regulator);
    const results: number[] = [];
    for (let i = 0; i < 6; i++) {
      results.push((await call('identity-service', 'POST', '/mfa/verify', { token: regulator.token, body: { code: totpCode(regulator.secret!, totpStep(Date.now()) + 10) } })).status);
    }
    expect(results.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(results[5]).toBe(429);
  });

  it('stale MFA blocks regulator decisions until it is verified again', async () => {
    const stepUp = ['sandbox-lifecycle-service', 'POST', `/exit-certificates/${NIL}/issue`] as const;
    const hitl = ['reglens-service', 'POST', `/findings/${NIL}/hitl`] as const;
    const fresh = await call(stepUp[0], stepUp[1], stepUp[2], { token: admin.token });
    expect(fresh.status).toBe(404);
    expect(fresh.json.error).toBe('certificate_not_found');
    await ageMfa(admin);
    for (const [svc, method, path] of [stepUp, hitl]) {
      const r = await call(svc, method, path, { token: admin.token, body: { action: 'APPROVE' } });
      expect(r.status, `${svc}${path}`).toBe(403);
      expect(r.json.error).toBe('mfa_step_up_required');
    }
    const brk = await call('identity-service', 'POST', '/break-glass', { token: admin.token, body: { org_id: otherOrg, reason: 'stale mfa test' } });
    expect(brk.status).toBe(403);
    expect(brk.json.error).toBe('mfa_step_up_required');
    const re = await call('identity-service', 'POST', '/mfa/verify', { token: admin.token, body: { code: nextCode(admin, 1) } });
    expect(re.status).toBeLessThan(300);
    const after = await call(stepUp[0], stepUp[1], stepUp[2], { token: admin.token });
    expect(after.json.error).toBe('certificate_not_found');
  });

  it('a regulator-decision route refuses a non-decision role even when the account is signed in', async () => {
    await login(innovator);
    for (const [svc, method, path, body] of [
      ['sandbox-lifecycle-service', 'POST', `/exit-certificates/${NIL}/issue`, {}],
      ['sandbox-lifecycle-service', 'POST', `/evidence-packs/${NIL}/hitl-approve`, {}],
      ['sandbox-lifecycle-service', 'POST', `/applications/${NIL}/transition`, { status: 'SELECTED' }],
      ['reglens-service', 'POST', '/runs', { query_text: 'x' }],
      ['reglens-service', 'POST', `/findings/${NIL}/hitl`, { action: 'APPROVE' }],
      ['regulator-workflow-service', 'POST', '/directives', {}],
      ['notification-service', 'POST', '/send', {}],
      ['observation-deck-service', 'GET', '/deck', undefined],
    ] as Array<[string, string, string, unknown]>) {
      const r = await call(svc, method, path, { token: innovator.token, body });
      expect(r.status, `${method} ${svc}${path}`).toBe(403);
      expect(r.json.error).toBe('role_not_permitted');
    }
  });

  it('an applicant may still submit or withdraw their own application', async () => {
    for (const status of ['SUBMITTED', 'WITHDRAWN']) {
      const r = await call('sandbox-lifecycle-service', 'POST', `/applications/${NIL}/transition`, { token: innovator.token, body: { status } });
      expect(r.status).toBe(404);
      expect(r.json.error).toBe('application_not_found');
    }
  });
});

describe('identity-service route classification (G-021)', () => {
  it('public health is open and credential exchange needs valid credentials', async () => {
    expect((await call('identity-service', 'GET', '/health')).status).toBe(200);
    expect((await call('identity-service', 'POST', '/sessions', { body: { email: innovator.email, password: 'wrong-password-value' } })).status).toBe(401);
    expect((await call('identity-service', 'POST', '/sessions', { body: { email: 'nobody@test.invalid', password: 'wrong-password-value' } })).status).toBe(401);
  });

  it('authenticated self-service routes refuse a caller with no session', async () => {
    for (const [method, path] of [['GET', '/me'], ['GET', '/orgs'], ['GET', `/orgs/${otherOrg}`], ['GET', '/api-keys'], ['GET', '/break-glass']] as const) {
      expect((await call('identity-service', method, path)).status, `${method} ${path}`).toBe(401);
    }
    expect((await call('identity-service', 'POST', '/mfa/enroll')).status).toBe(401);
    expect((await call('identity-service', 'POST', '/mfa/verify', { body: { code: '123456' } })).status).toBe(401);
  });

  it('organisation lists and details are scoped to membership', async () => {
    const mine = await call('identity-service', 'GET', '/orgs', { token: innovator.token });
    expect(mine.status).toBe(200);
    expect(mine.json.orgs.map((o: { org_id: string }) => o.org_id)).toEqual([ownOrg]);
    expect((await call('identity-service', 'GET', `/orgs/${ownOrg}`, { token: innovator.token })).status).toBe(200);
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}`, { token: innovator.token })).status).toBe(403);
    const all = await call('identity-service', 'GET', '/orgs', { token: admin.token });
    expect(all.json.orgs.length).toBeGreaterThan(1);
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}`, { token: admin.token })).status).toBe(403);
  });

  it('platform operator routes need the platform admin role and fresh MFA', async () => {
    const body = { name: `Auth flow created ${runId}`, slug: `authflow-${runId}-created`, org_type: 'INNOVATOR' };
    expect((await call('identity-service', 'POST', '/orgs', { body })).status).toBe(401);
    expect((await call('identity-service', 'POST', '/orgs', { token: innovator.token, body })).status).toBe(403);
    await ageMfa(admin);
    const stale = await call('identity-service', 'POST', '/orgs', { token: admin.token, body });
    expect(stale.status).toBe(403);
    expect(stale.json.error).toBe('mfa_step_up_required');
    await freshMfa(admin);
    const ok = await call('identity-service', 'POST', '/orgs', { token: admin.token, body });
    expect(ok.status).toBe(201);
    createdOrgs.push(ok.json.org_id);
  });

  it('registration creates innovators only, and a role grant needs a platform admin', async () => {
    const email = `authflow-${runId}-signup@test.invalid`;
    const good = { email, display_name: 'Signup', password: `pw-${randomBytes(12).toString('hex')}` };
    expect((await call('identity-service', 'POST', '/users', { body: { ...good, role: 'PLATFORM_ADMIN' } })).status).toBe(401);
    expect((await call('identity-service', 'POST', '/users', { token: innovator.token, body: { ...good, role: 'PLATFORM_ADMIN' } })).status).toBe(403);
    expect((await call('identity-service', 'POST', '/users', { body: { ...good, password: 'short' } })).status).toBe(400);
    expect((await call('identity-service', 'POST', '/users', { body: { ...good, email: 'not-an-email' } })).status).toBe(400);
    const created = await call('identity-service', 'POST', '/users', { body: good });
    expect(created.status).toBe(201);
    expect(created.json.role).toBe('INNOVATOR_USER');
    createdUsers.push(created.json.id);
    expect((await call('identity-service', 'POST', '/users', { body: good })).status).toBe(409);
  });

  it('API keys need an owner or admin of the organisation they belong to', async () => {
    await login(plainMember);
    const mk = (u: TestUser, org?: string) => call('identity-service', 'POST', '/api-keys', { token: u.token, headers: org ? { 'x-org-id': org } : {}, body: { label: `flow-${runId}` } });
    expect((await call('identity-service', 'POST', '/api-keys', { body: { label: 'x' } })).status).toBe(401);
    expect((await mk(plainMember)).status).toBe(403);
    expect((await mk(owner, otherOrg)).status).toBe(403);
    const made = await mk(owner);
    expect(made.status).toBe(201);
    expect(made.json.token).toMatch(/^bs_/);
    const list = await call('identity-service', 'GET', '/api-keys', { token: plainMember.token });
    expect(list.json.api_keys.some((k: { id: string }) => k.id === made.json.id)).toBe(true);
    const foreign = await call('identity-service', 'POST', `/api-keys/${made.json.id}/revoke`, { token: admin.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
    expect(foreign.json.error).toBe('api_key_not_found');
    const revoked = await call('identity-service', 'POST', `/api-keys/${made.json.id}/revoke`, { token: owner.token });
    expect(revoked.json.status).toBe('REVOKED');
  });

  it('key lifecycle: rotation keeps the old key for a grace period, a leaked rotated key is revocable, an expired key shows as expired, a suspended organisation loses its keys', async () => {
    const mk = await call('identity-service', 'POST', '/api-keys', { token: owner.token, body: { label: `life-${runId}` } });
    const verify = (k: string) => call('identity-service', 'GET', '/api-keys/verify', { headers: { 'x-api-key': k } });
    expect((await verify(mk.json.token)).json.api_key_id).toBe(mk.json.id);
    const rot = await call('identity-service', 'POST', `/api-keys/${mk.json.id}/rotate`, { token: owner.token });
    expect(rot.json.rotated_from).toBe(mk.json.id);
    expect((await verify(mk.json.token)).json.api_key_id).toBe(mk.json.id); // grace period
    expect((await verify(rot.json.token)).json.api_key_id).toBe(rot.json.id);
    const rev = await call('identity-service', 'POST', `/api-keys/${mk.json.id}/revoke`, { token: owner.token });
    expect(rev.json.status).toBe('REVOKED');
    expect((await verify(mk.json.token)).json.error).toBe('invalid_or_revoked_api_key');
    expect((await call('identity-service', 'POST', `/api-keys/${mk.json.id}/revoke`, { token: owner.token })).json.error).toBe('invalid_state');
    await pool.query(`UPDATE api_keys SET expires_at = now() - interval '1 minute' WHERE id = $1`, [rot.json.id]);
    expect((await verify(rot.json.token)).json.error).toBe('invalid_or_revoked_api_key');
    const listed = await call('identity-service', 'GET', '/api-keys', { token: owner.token });
    expect(listed.json.api_keys.find((k: { id: string }) => k.id === rot.json.id).effective_status).toBe('EXPIRED');
    const live = await call('identity-service', 'POST', '/api-keys', { token: owner.token, body: { label: `susp-${runId}` } });
    expect((await verify(live.json.token)).json.api_key_id).toBe(live.json.id);
    await pool.query(`UPDATE organizations SET status = 'SUSPENDED' WHERE org_id = $1`, [ownOrg]);
    try { expect((await verify(live.json.token)).json.error).toBe('invalid_or_revoked_api_key'); }
    finally { await pool.query(`UPDATE organizations SET status = 'ACTIVE' WHERE org_id = $1`, [ownOrg]); }
  });

  it('workspace key renewal extends a near-expiry key in place, and never revives a revoked or rotated one', async () => {
    const ws = randomUUID();
    const svc = { 'x-service-token': SERVICE_TOKEN };
    const renew = () => call('identity-service', 'POST', '/internal/workspace-keys/renew', { headers: svc, body: { org_id: ownOrg, workspace_id: ws } });
    const insert = async (status: string, expiresInDays: number) => {
      const id = randomUUID();
      const token = `bs_${randomBytes(24).toString('base64url')}`;
      await pool.query(
        `INSERT INTO api_keys (id, org_id, label, key_hash, key_prefix, status, expires_at, workspace_id) VALUES ($1, $2, $3, $4, $5, $6, now() + make_interval(days => $7::int), $8)`,
        [id, ownOrg, `renew-${runId}`, createHash('sha256').update(token).digest('hex'), token.slice(0, 10), status, expiresInDays, ws],
      );
      return { id, token };
    };
    expect((await call('identity-service', 'POST', '/internal/workspace-keys/renew', { body: { org_id: ownOrg, workspace_id: ws } })).status).toBe(401);
    const far = await insert('ACTIVE', 25);
    expect((await renew()).json.renewed).toBe(0); // more than the window left
    await pool.query(`UPDATE api_keys SET expires_at = now() + interval '3 days' WHERE id = $1`, [far.id]);
    const r = await renew();
    expect(r.json.renewed).toBe(1);
    const after = (await pool.query(`SELECT expires_at > now() + interval '29 days' AS ok FROM api_keys WHERE id = $1`, [far.id])).rows[0];
    expect(after.ok).toBe(true);
    const verify = (k: string) => call('identity-service', 'GET', '/api-keys/verify', { headers: { 'x-api-key': k, 'x-workspace-id': ws } });
    expect((await verify(far.token)).json.api_key_id).toBe(far.id); // same secret still works
    await pool.query(`UPDATE api_keys SET expires_at = now() - interval '1 day' WHERE id = $1`, [far.id]);
    expect((await verify(far.token)).json.error).toBe('invalid_or_revoked_api_key');
    expect((await renew()).json.renewed).toBe(1); // a lapsed key of a live workspace is renewed
    expect((await verify(far.token)).json.api_key_id).toBe(far.id);
    const dead = await insert('REVOKED', 1);
    const rotated = await insert('ROTATED', 1);
    await pool.query(`UPDATE api_keys SET status = 'REVOKED' WHERE id = $1`, [far.id]);
    expect((await renew()).json.renewed).toBe(0);
    for (const k of [dead, rotated]) expect((await pool.query(`SELECT expires_at < now() + interval '2 days' AS soon FROM api_keys WHERE id = $1`, [k.id])).rows[0].soon).toBe(true);
    const log = await pool.query(`SELECT reason FROM api_key_status_log WHERE api_key_id = $1 AND reason LIKE 'renewed to%'`, [far.id]);
    expect(log.rowCount).toBe(2);
  });

  it('break-glass grants are listed only to organisation administrators', async () => {
    const asMember = await call('identity-service', 'GET', '/break-glass', { token: plainMember.token, headers: { 'x-org-id': ownOrg } });
    expect(asMember.status).toBe(403);
    const asOwner = await call('identity-service', 'GET', '/break-glass', { token: owner.token, headers: { 'x-org-id': ownOrg } });
    expect(asOwner.status).toBe(200);
    expect(Array.isArray(asOwner.json.grants)).toBe(true);
    expect((await call('identity-service', 'GET', '/break-glass', { token: owner.token, headers: { 'x-org-id': otherOrg } })).status).toBe(403);
  });

  it('service-account routes refuse a human bearer token', async () => {
    const q = `/break-glass-check?org_id=${otherOrg}&user_id=${admin.id}`;
    expect((await call('identity-service', 'GET', q, { token: admin.token })).status).toBe(401);
    const svc = await call('identity-service', 'GET', q, { headers: { 'x-service-token': SERVICE_TOKEN } });
    expect(svc.status).toBe(200);
    expect(svc.json.active).toBe(false);
    expect((await call('identity-service', 'GET', '/api-keys/verify')).json.error).toBe('unauthorized');
  });

  it('another tenant\'s records need an approved break-glass grant', async () => {
    await freshMfa(admin);
    const noGrant = await call('identity-service', 'GET', `/orgs/${otherOrg}/export`, { token: admin.token });
    expect(noGrant.json.error).toBe('break_glass_required');
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}/export`, { token: innovator.token })).status).toBe(403);
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}/export`)).status).toBe(401);
  });

  it('a break-glass request is recorded for a platform admin with fresh MFA and cannot be decided by the requester', async () => {
    await freshMfa(admin);
    const req = await call('identity-service', 'POST', '/break-glass', { token: admin.token, body: { org_id: otherOrg, reason: `auth flow ${runId}` } });
    expect(req.status).toBe(201);
    expect(req.json.status).toBe('REQUESTED');
    const self = await call('identity-service', 'POST', `/break-glass/${req.json.id}/approve`, { token: admin.token, body: {} });
    expect(self.json.error).toBeDefined();
    expect(self.json.status).toBeUndefined();
    await ageMfa(admin);
    const stale = await call('identity-service', 'POST', `/break-glass/${req.json.id}/approve`, { token: admin.token, body: {} });
    expect(stale.status).toBe(403);
    expect(stale.json.error).toBe('mfa_step_up_required');
    await pool.query(`UPDATE access_grants SET deleted_at = now() WHERE id = $1`, [req.json.id]);
  });

  it('an approved break-glass grant opens another tenant to the operator until it is revoked, and is recorded in access_grants', async () => {
    const tenantOwner = await makeUser('tenantowner', 'INNOVATOR_USER', otherOrg, 'OWNER');
    await login(tenantOwner);
    await freshMfa(tenantOwner);
    await freshMfa(admin);
    const req = await call('identity-service', 'POST', '/break-glass', { token: admin.token, body: { org_id: otherOrg, reason: `mandate ${runId}` } });
    expect(req.status).toBe(201);
    const id = req.json.id as string;
    const row = (await pool.query(`SELECT grant_type_code, grantee_user_id, requested_by_user_id, mandate_ref, status, expires_at FROM access_grants WHERE id = $1`, [id])).rows[0];
    expect(row).toMatchObject({ grant_type_code: 'BREAK_GLASS', grantee_user_id: admin.id, requested_by_user_id: admin.id, mandate_ref: `mandate ${runId}`, status: 'REQUESTED', expires_at: null });
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}/export`, { token: admin.token })).json.error).toBe('break_glass_required');
    const ok = await call('identity-service', 'POST', `/break-glass/${id}/approve`, { token: tenantOwner.token, body: { reason: 'approved' } });
    expect(ok.json.status).toBe('APPROVED');
    expect(ok.json.expires_at).toBeTruthy();
    const exp = await call('identity-service', 'GET', `/orgs/${otherOrg}/export`, { token: admin.token });
    expect(exp.json.error).toBeUndefined();
    const check = await call('identity-service', 'GET', `/break-glass-check?org_id=${otherOrg}&user_id=${admin.id}`, { headers: { 'x-service-token': SERVICE_TOKEN } });
    expect(check.json.active).toBe(true);
    await freshMfa(admin);
    expect((await call('identity-service', 'POST', `/break-glass/${id}/revoke`, { token: admin.token, body: { reason: 'done' } })).json.status).toBe('REVOKED');
    expect((await call('identity-service', 'GET', `/orgs/${otherOrg}/export`, { token: admin.token })).json.error).toBe('break_glass_required');
    const log = (await pool.query(`SELECT new_status FROM access_grant_status_log WHERE access_grant_id = $1 ORDER BY changed_at, status_log_id`, [id])).rows.map((r) => r.new_status);
    expect(log).toEqual(['REQUESTED', 'APPROVED', 'REVOKED']);
    expect((await pool.query(`SELECT status FROM access_grants WHERE id = $1`, [id])).rows[0].status).toBe('REVOKED');
    await pool.query(`UPDATE access_grants SET deleted_at = now() WHERE id = $1`, [id]);
  });

  it('an API key for a workspace is checked with workspace-service, which owns workspaces (M3-6)', async () => {
    const own = randomUUID(); const foreign = randomUUID();
    await pool.query(`INSERT INTO workspaces (id, org_id, status) VALUES ($1, $2, 'READY'), ($3, $4, 'READY')`, [own, ownOrg, foreign, otherOrg]);
    try {
      const ok = await call('identity-service', 'POST', '/api-keys', { token: owner.token, body: { label: 'ws key', workspace_id: own } });
      expect(ok.json.error).toBeUndefined();
      expect(ok.json.workspace_id).toBe(own);
      const wrong = await call('identity-service', 'POST', '/api-keys', { token: owner.token, body: { label: 'ws key', workspace_id: foreign } });
      expect(wrong.json.error).toBe('workspace_not_found_in_org');
      const q = `/internal/orgs/${ownOrg}/workspaces/${own}`;
      expect((await call('workspace-service', 'GET', q)).status).toBe(401);
      expect((await call('workspace-service', 'GET', q, { token: owner.token })).status).toBe(401);
      expect((await call('workspace-service', 'GET', q, { headers: { 'x-service-token': SERVICE_TOKEN } })).json).toEqual({ exists: true });
      expect((await call('workspace-service', 'GET', `/internal/orgs/${otherOrg}/workspaces/${own}`, { headers: { 'x-service-token': SERVICE_TOKEN } })).json).toEqual({ exists: false });
    } finally {
      await pool.query(`UPDATE workspaces SET deleted_at = now(), status = 'DESTROYED' WHERE id = ANY($1::uuid[])`, [[own, foreign]]);
    }
  });

  it('a disabled account loses access to existing sessions and cannot log in', async () => {
    const victim = await makeUser('disabled', 'INNOVATOR_USER', ownOrg);
    await login(victim);
    expect((await call('identity-service', 'GET', '/me', { token: victim.token })).status).toBe(200);
    await pool.query(`UPDATE users SET deleted_at = now() WHERE id = $1`, [victim.id]);
    expect((await call('identity-service', 'GET', '/me', { token: victim.token })).status).toBe(401);
    expect((await login(victim)).status).toBe(401);
  });

  it('signing out ends the session', async () => {
    const u = await makeUser('signout', 'INNOVATOR_USER', ownOrg);
    await login(u);
    expect((await call('identity-service', 'GET', '/me', { token: u.token })).status).toBe(200);
    await call('identity-service', 'POST', '/sessions/revoke', { token: u.token });
    expect((await call('identity-service', 'GET', '/me', { token: u.token })).status).toBe(401);
  });
});
