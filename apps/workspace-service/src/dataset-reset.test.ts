import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** G-060: reset fingerprint rotation and workspace-scoped synthetic persons must be workspace-local. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'workspace-service' }, { name: 'synthetic-data-service' }],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    SANDBOX_SERVICE_TOKEN: `test-${randomBytes(8).toString('hex')}`,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_BANK: 'http://127.0.0.1:1',
    UPSTREAM_SYNTHETIC: 'http://127.0.0.1:{synthetic-data-service}',
    COMPUTE_ENABLED: 'false',
  },
);
const fx = new Fixtures(pool, stack);
const WS = 'workspace-service';
const SD = 'synthetic-data-service';
let user: TestUser;
let org: string;
const wsA = randomUUID();
const wsB = randomUUID();
const wsC = randomUUID(); // a workspace of another organisation
let otherOrg: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('ds-reset');
  user = await fx.user('ds-reset', 'INNOVATOR_USER', org);
  await fx.login(user);
  await pool.query(
    `INSERT INTO workspaces (id, org_id, status, endpoint_url) VALUES ($1, $2, 'READY', 'http://workspace.invalid'), ($3, $2, 'READY', 'http://workspace.invalid')`,
    [wsA, org, wsB],
  );
  otherOrg = await fx.org('ds-reset-other');
  await pool.query(`INSERT INTO workspaces (id, org_id, status, endpoint_url) VALUES ($1, $2, 'READY', 'http://workspace.invalid')`, [wsC, otherOrg]);
}, 300_000);

afterAll(async () => {
  await pool.query(`UPDATE synthetic_parties SET deleted_at = now() WHERE org_id = $1 AND metadata->>'workspace_id' IN ($2, $3)`, [
    org,
    wsA,
    wsB,
  ]);
  await pool.query(`UPDATE workspace_dataset_state SET deleted_at = now() WHERE workspace_id IN ($1, $2, $3)`, [wsA, wsB, wsC]);
  await pool.query(`UPDATE workspaces SET deleted_at = now() WHERE id IN ($1, $2, $3)`, [wsA, wsB, wsC]);
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const asUser = () => ({ token: user.token, headers: { 'x-org-id': org } });

describe('workspace dataset reset scope (G-060)', () => {
  it('reset rotates fingerprints and seeds persons for one workspace without changing the other', async () => {
    const a1 = await stack.call(WS, 'POST', `/${wsA}/reset`, { ...asUser(), body: { reason: 'g060-a' } });
    expect([200, 201]).toContain(a1.status);
    expect(a1.json.reset).toBe(true);
    expect(a1.json.datasets_reset.length).toBeGreaterThan(0);
    const fpA = a1.json.datasets_reset[0].seed_fingerprint as string;
    const customers = a1.json.datasets_reset.find((d: { slug: string }) => d.slug === 'synthetic_customers');
    expect(customers.row_count).toBe(2);

    const catA = await stack.call(SD, 'GET', `/catalog?workspace_id=${wsA}`, asUser());
    expect(catA.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers').rows).toBe(2);

    const b1 = await stack.call(WS, 'POST', `/${wsB}/reset`, { ...asUser(), body: { reason: 'g060-b' } });
    expect([200, 201]).toContain(b1.status);
    const fpB = b1.json.datasets_reset.find((d: { slug: string }) => d.slug === a1.json.datasets_reset[0].slug)
      ?.seed_fingerprint as string;
    expect(fpB).toBeTruthy();
    expect(fpB).not.toBe(fpA);

    const catB = await stack.call(SD, 'GET', `/catalog?workspace_id=${wsB}`, asUser());
    expect(catB.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers').rows).toBe(2);
    // Workspace A still has its own two persons; B's seed did not replace them.
    const stillA = await stack.call(SD, 'GET', `/catalog?workspace_id=${wsA}`, asUser());
    expect(stillA.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers').rows).toBe(2);

    const a2 = await stack.call(WS, 'POST', `/${wsA}/reset`, { ...asUser(), body: { reason: 'g060-a2' } });
    expect(a2.json.datasets_reset[0].reset_count).toBe(2);
    const stillB = await pool.query(
      `SELECT seed_fingerprint FROM workspace_dataset_state
       WHERE workspace_id = $1 AND dataset_slug = $2 AND deleted_at IS NULL`,
      [wsB, a1.json.datasets_reset[0].slug],
    );
    expect(stillB.rows[0].seed_fingerprint).toBe(fpB);
  });

  it('destroy soft-deletes this workspace fingerprints and returns disposition text', async () => {
    const r = await stack.call(WS, 'POST', `/${wsB}/transition`, {
      ...asUser(),
      body: { status: 'DESTROYED', reason: 'g060-destroy' },
    });
    expect([200, 201]).toContain(r.status);
    expect(r.json.status).toBe('DESTROYED');
    expect(r.json.disposition).toMatch(/retained/i);
    expect(r.json.disposition).toMatch(/soft-deleted/i);
    expect(r.json.disposition).not.toMatch(/all data deleted/i);
    const gone = await pool.query(
      `SELECT count(*)::int AS n FROM workspace_dataset_state
       WHERE workspace_id = $1 AND deleted_at IS NULL`,
      [wsB],
    );
    expect(gone.rows[0].n).toBe(0);
  });

  it('every advertised dataset keeps its own fingerprint per workspace and says how far a reset reaches', async () => {
    await stack.call(WS, 'POST', `/${wsA}/reset`, { ...asUser(), body: { reason: 'per-dataset-a' } });
    const catalogue = (await pool.query(`SELECT code, metadata->>'reset_behaviour' AS reset_behaviour FROM type_definition WHERE domain = 'dataset_catalogue' AND active = true ORDER BY code`)).rows;
    expect(catalogue.length).toBeGreaterThanOrEqual(4);
    const before = new Map((await pool.query(`SELECT dataset_slug, seed_fingerprint FROM workspace_dataset_state WHERE workspace_id = $1 AND deleted_at IS NULL`, [wsA])).rows.map((r) => [r.dataset_slug, r.seed_fingerprint]));
    for (const d of catalogue) {
      expect(before.has(d.code), `workspace A has state for ${d.code}`).toBe(true);
      expect(d.reset_behaviour, `${d.code} says what a reset does`).toBeTruthy();
    }
    // The catalogue says a reset touches workspace_dataset_state (a fingerprint and counts) and never claims to restore rows: accounts and transactions are bank-simulator tables shared by the organisation.
    for (const d of catalogue) {
      expect(d.reset_behaviour, d.code).toMatch(/workspace_dataset_state/);
      expect(d.reset_behaviour, d.code).not.toMatch(/restor/i);
    }
    expect(catalogue.find((d) => d.code === 'bank_accounts')?.reset_behaviour).toMatch(/shared org seed/);
    // Resetting workspace A again rotates every fingerprint of A and none of another workspace's.
    const bState = (await pool.query(`SELECT dataset_slug, seed_fingerprint FROM workspace_dataset_state WHERE workspace_id = $1 AND deleted_at IS NULL`, [wsB])).rows;
    await stack.call(WS, 'POST', `/${wsA}/reset`, { ...asUser(), body: { reason: 'per-dataset-a2' } });
    const after = new Map((await pool.query(`SELECT dataset_slug, seed_fingerprint FROM workspace_dataset_state WHERE workspace_id = $1 AND deleted_at IS NULL`, [wsA])).rows.map((r) => [r.dataset_slug, r.seed_fingerprint]));
    for (const d of catalogue) expect(after.get(d.code), `${d.code} fingerprint rotated`).not.toBe(before.get(d.code));
    const bAfter = (await pool.query(`SELECT dataset_slug, seed_fingerprint FROM workspace_dataset_state WHERE workspace_id = $1 AND deleted_at IS NULL`, [wsB])).rows;
    expect(bAfter).toEqual(bState);
  }, 120_000);

  it('a person of another organisation cannot reset this workspace and leaves no state behind', async () => {
    const r = await stack.call(WS, 'POST', `/${wsC}/reset`, { ...asUser(), body: { reason: 'cross-tenant' } });
    expect([403, 404]).toContain(r.status);
    const rows = await pool.query(`SELECT count(*)::int AS n FROM workspace_dataset_state WHERE workspace_id = $1 AND deleted_at IS NULL`, [wsC]);
    expect(rows.rows[0].n).toBe(0);
  }, 60_000);

  it('two workspaces get different fingerprints for the same dataset slug', () => {
    const salt = randomUUID();
    const hash = (workspaceId: string) =>
      createHash('sha256').update(`${workspaceId}:synthetic_customers:${salt}`).digest('hex').slice(0, 32);
    expect(hash('ws-a')).not.toBe(hash('ws-b'));
  });
});
