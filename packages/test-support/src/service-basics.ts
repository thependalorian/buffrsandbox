import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, NIL, Stack, type TestUser } from './index';

/**
 * The behaviour every tenant-scoped service must show, run against the real service and the dev database:
 * the health route is open, a request without a session is refused, a forged organisation and role without a session is refused,
 * and a signed-in member of an organisation can read the service's own route. Services with richer rules add their own tests beside this.
 */
export type ServiceBasics = {
  /** Directory name of the service under apps/. */
  service: string;
  /** A GET route a signed-in member can read (a list, or a lookup that answers not found for an unknown id). */
  readPath?: string;
  /** Role of the signed-in member; defaults to INNOVATOR_USER. Routes limited to supervisors need REGULATOR. */
  role?: 'INNOVATOR_USER' | 'REGULATOR' | 'PLATFORM_ADMIN';
  /** Statuses accepted for the read route; defaults to 200 only. A lookup of an unknown id answers 404. */
  readStatuses?: number[];
  /** Route that proves a refusal when no session is sent; defaults to readPath. Services that authenticate with an access token use this. */
  guardedPath?: string;
  /** Extra services to start beside identity and audit. */
  upstreams?: string[];
};

/** Registers the checks every service passes: the health route is open and names the service, a request with no session is refused, a forged organisation and role without a session is refused, and (when a read path is given) a signed-in member reads it. */
export function serviceBasics(spec: ServiceBasics): void {
  const root = join(process.cwd(), '../..');
  const pool = getPool();
  const upstreams = (spec.upstreams ?? []).map((name) => ({ name }));
  const stack = new Stack(root, [{ name: 'identity-service' }, { name: 'audit-service' }, ...upstreams, { name: spec.service }], {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  });
  const fx = new Fixtures(pool, stack);
  let member: TestUser;
  let org: string;
  const guarded = spec.guardedPath ?? spec.readPath ?? '/';

  describe(`${spec.service} basics`, () => {
    beforeAll(async () => {
      await stack.start();
      org = await fx.org('basics');
      member = await fx.user('basics', spec.role ?? 'INNOVATOR_USER', org);
      await fx.login(member);
      // Supervisor and admin sessions are refused until strong authentication is enrolled, so the member enrols first.
      if (spec.role === 'REGULATOR' || spec.role === 'PLATFORM_ADMIN') await fx.enrolAndVerify(member);
    }, 300_000);

    afterAll(async () => {
      stack.stop();
      await fx.retire();
      await pool.end();
    }, 60_000);

    it('the health route is open and names the service', async () => {
      const r = await stack.call(spec.service, 'GET', '/health');
      expect(r.status).toBe(200);
      expect(r.json.service).toBe(spec.service);
    });

    it('a request with no session is refused', async () => {
      const r = await stack.call(spec.service, 'GET', guarded);
      expect(r.status).toBe(401);
    });

    it('a forged organisation and role without a session is refused', async () => {
      const r = await stack.call(spec.service, 'GET', guarded, { headers: { 'x-org-id': NIL, 'x-user-role': 'PLATFORM_ADMIN', 'x-user-id': NIL } });
      expect(r.status).toBe(401);
    });

    if (spec.readPath) {
      it('a signed-in member reads the service route', async () => {
        const r = await stack.call(spec.service, 'GET', spec.readPath!, { token: member.token, headers: { 'x-org-id': org } });
        expect(spec.readStatuses ?? [200]).toContain(r.status);
        expect(typeof r.json).toBe('object');
      });
    }
  });
}
