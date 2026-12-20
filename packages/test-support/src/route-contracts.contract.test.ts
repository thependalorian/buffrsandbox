import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { totpCode, totpStep } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, NIL, Stack, type Res, type TestUser } from './index';
import { directDeps, upstreamEnvFor } from './upstreams';

/**
 * Per-route contracts (plan row 14). For each service, `db/api/contracts/<service>.json` lists every route with the request to send and the
 * success status it must answer. The service starts with the services it calls directly; a signed-in administrator, a service token or no
 * credentials (`as`) makes each call in file order. `capture` stores a value from a response (`{"id": "id"}` reads `json.id`) and later
 * entries use it as `{id}` in `params`, `query`, `body` or `headers`. Built-in values: `{org}`, `{user}`, `{email}`, `{password}` (the administrator's), `{nil}`,
 * `{totp:name}`, the current one-time code for a captured authenticator secret, a whole-string `"{int:name}"`, which becomes a JSON number, and `"{raw:name}"`, which inserts a captured object or array as JSON.
 * An entry is one of: `status` (+ optional `params`, `query`, `body`, `headers`, `capture`, `as`), `exempt` (a reason code), or `todo`.
 * `actors` adds named users (`role`, `org` defaulting to the run's organisation, `member`, `mfa` to enrol a factor); an entry's `as` names one. A 2xx answer
 * whose body has a top-level `error` fails unless the entry says `errorOk`; `expect` maps a response path to the value it must hold (a payment that
 * answers 201 with `status: FAILED` is not a success). `direct_deps: false` starts only the service, identity, audit and `needs` (a service with many optional upstreams that a small machine cannot all run). `setup_include` names shared setup files in `db/api/contracts/shared/`. `setup` is a list of steps run first: either a call to any service in the stack (`service`, `method`, `path`, then the same fields as an entry,
 * status required), for values a route needs from another service such as an access token, or a parameterised `sql` statement with `args` (rows a
 * route reads but no route creates; `capture` then reads columns of the first returned row). Built-ins also include fresh `{uuid1}` to `{uuid4}`, `{demo_client_basic}`, `{pkce_verifier}` with its `{pkce_challenge}`, and a fresh P-256 key as `{p256_public_pem}`, `{p256_jwk_x}`, `{p256_jwk_y}`. `CONTRACT_SERVICES=a,b` runs only those services. A `todo` entry fails the run; `scripts/route-contracts-check.mjs` ratchets the count.
 */
const ROOT = join(process.cwd(), '../..');
/** Key material and client credentials made at run time, so contract JSON holds no token-shaped literal for the secret scan to flag. */
function generatedBuiltins(): Record<string, string> {
  const pkceVerifier = `contract-pkce-${randomUUID()}`;
  const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' }) as { x: string; y: string };
  return {
    // The oidc-service development client seeded in apps/oidc-service/src/main.ts.
    demo_client_basic: `Basic ${Buffer.from('sandbox_client_demo:sandbox_secret_demo_123').toString('base64')}`,
    pkce_verifier: pkceVerifier,
    pkce_challenge: createHash('sha256').update(pkceVerifier).digest('base64url'),
    p256_public_pem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    p256_jwk_x: jwk.x,
    p256_jwk_y: jwk.y,
  };
}
const DIR = join(ROOT, 'db/api/contracts');
type Entry = {
  status?: number | number[];
  as?: string; // 'admin' (default), 'service', 'none', or the name of an entry in `actors`
  params?: Record<string, string>;
  query?: Record<string, string>;
  body?: unknown;
  headers?: Record<string, string>;
  capture?: Record<string, string>;
  exempt?: string;
  todo?: boolean;
  before?: { sql: string; args?: string[]; capture?: Record<string, string> }[]; // parameterised SQL run first, to put a row in the state the route needs
  expect?: Record<string, string | number | boolean | null>; // dotted response path to the value it must equal, for a 2xx that still reports a failed outcome
  errorOk?: boolean; // the success body carries a top-level `error` on purpose
};
type Step = Entry & { service?: string; method?: string; path?: string; sql?: string; args?: string[] };
type Actor = { role: string; org?: string; member?: string; mfa?: boolean };
type Contract = { service: string; direct_deps?: boolean; setup_include?: string[]; actors?: Record<string, Actor>; needs?: string[]; env?: Record<string, string>; setup?: Step[]; routes: Record<string, Entry> };

const ONLY = process.env.CONTRACT_SERVICES?.split(',').filter(Boolean);
/** Pulls in the shared setup files a contract names (`db/api/contracts/shared/<name>.json`): their steps run first, and their services, environment and actors are added. */
function withShared(c: Contract): Contract {
  let out = c;
  for (const name of [...(c.setup_include ?? [])].reverse()) {
    const sh = JSON.parse(readFileSync(join(DIR, 'shared', `${name}.json`), 'utf8')) as Pick<Contract, 'needs' | 'env' | 'actors' | 'setup'>;
    out = { ...out, needs: [...(sh.needs ?? []), ...(out.needs ?? [])], env: { ...(sh.env ?? {}), ...(out.env ?? {}) }, actors: { ...(sh.actors ?? {}), ...(out.actors ?? {}) }, setup: [...(sh.setup ?? []), ...(out.setup ?? [])] };
  }
  return out;
}
const contracts: Contract[] = readdirSync(DIR)
  .filter((f) => f.endsWith('.json') && f !== 'baseline.json' && f !== 'exempt-reasons.json')
  .map((f) => withShared(JSON.parse(readFileSync(join(DIR, f), 'utf8')) as Contract))
  .filter((c) => !ONLY || ONLY.includes(c.service));

const pick = (obj: unknown, path: string): unknown => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
const fill = <T>(v: T, vars: Record<string, string>): T =>
  JSON.parse(
    JSON.stringify(v ?? null)
      .replace(/"\{raw:([A-Za-z_][A-Za-z0-9_]*)\}"/g, (m, k) => (k in vars ? vars[k]! : m)) // a whole-string "{raw:name}" becomes the captured JSON value
      .replace(/"\{int:([A-Za-z_][A-Za-z0-9_]*)\}"/g, (m, k) => (k in vars && /^-?\d+$/.test(vars[k]!) ? vars[k]! : m)) // a whole-string "{int:name}" becomes a JSON number
      .replace(/\{totp:([A-Za-z_][A-Za-z0-9_]*)\}/g, (m, k) => (k in vars ? totpCode(vars[k]!, totpStep(Date.now())) : m))
      .replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (m, k) => (k in vars ? JSON.stringify(vars[k]!).slice(1, -1) : m)), // escaped: the value lands inside a JSON string
  ) as T;

describe.each(contracts.map((c) => [c.service, c] as const))('route contracts: %s', (service, contract) => {
  const token = `t-${randomBytes(12).toString('hex')}`;
  const names = [...new Set([service, 'identity-service', 'audit-service', ...(contract.direct_deps === false ? [] : directDeps(ROOT, service)), ...(contract.needs ?? [])])];
  const stack = new Stack(ROOT, names.map((name) => ({ name })), {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    WORKSPACE_COMPUTE_ENABLED: '0',
    SANDBOX_SERVICE_TOKEN: token,
    // The same constants the other key-using tests use: keys stored in the shared database are wrapped by them and cannot be unwrapped by a random master.
    KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
    KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
    ...upstreamEnvFor(names),
    ...(contract.env ?? {}),
  });
  const pool = getPool();
  const fx = new Fixtures(pool, stack);
  let admin: TestUser;
  let org: string;
  const actors = new Map<string, { user: TestUser; org: string }>();

  beforeAll(async () => {
    await stack.start();
    org = await fx.org(`contract-${service.slice(0, 20)}`);
    admin = await fx.user(`contract-${service.slice(0, 20)}`, 'PLATFORM_ADMIN', org, 'OWNER');
    const r = await fx.login(admin);
    if (!admin.token) throw new Error(`sign-in failed: ${r.status} ${JSON.stringify(r.json)}`);
    await fx.enrolAndVerify(admin);
    for (const [name, a] of Object.entries(contract.actors ?? {})) {
      const u = await fx.user(`contract-${name}`, a.role, a.org ?? org, a.member ?? 'MEMBER');
      await fx.login(u);
      if (a.mfa !== false) await fx.enrolAndVerify(u);
      actors.set(name, { user: u, org: a.org ?? org });
    }
  }, 300_000);
  afterAll(async () => {
    stack.stop();
    await fx.retire().catch(() => undefined);
  }, 60_000);

  it('answers every route with its documented success status', async () => {
    const vars: Record<string, string> = { org, user: admin.id, email: admin.email, password: admin.password, nil: NIL, uuid1: randomUUID(), uuid2: randomUUID(), uuid3: randomUUID(), uuid4: randomUUID(), ...generatedBuiltins() };
    const failures: string[] = [];
    const run = async (key: string, target: string, method: string, rawPath: string, e: Entry) => {
      const params = fill(e.params ?? {}, vars);
      const path = rawPath.replace(/:([A-Za-z_]+)/g, (_, p: string) => params[p] ?? NIL);
      const query = e.query ? `?${new URLSearchParams(fill(e.query, vars)).toString()}` : '';
      const as = e.as ?? 'admin';
      const actor = actors.get(as);
      const session = as === 'admin' ? admin.token : actor?.user.token;
      const headers: Record<string, string> = { ...(as === 'service' ? { 'x-service-token': token, 'x-org-id': org } : as === 'none' ? {} : { 'x-org-id': actor?.org ?? org }), ...fill(e.headers ?? {}, vars) };
      let res: Res;
      try {
        res = await stack.call(target, method, path + query, { ...(session ? { token: session } : {}), headers, ...(method === 'GET' ? {} : { body: fill(e.body ?? {}, vars) }) });
      } catch (err) {
        failures.push(`${key}: no response (${String(err).slice(0, 80)})`);
        return;
      }
      if (process.env.CONTRACT_DEBUG) process.stderr.write(`CONTRACT ${key} -> ${res.status} ${JSON.stringify(res.json).slice(0, 260)}\n`);
      const want = Array.isArray(e.status) ? e.status : [e.status];
      if (want.includes(res.status) && res.status < 300 && !e.errorOk && typeof res.json?.error === 'string') failures.push(`${key}: ${res.status} with error "${res.json.error}"${typeof res.json.detail === 'string' ? ` (${res.json.detail.slice(0, 160)})` : ''}`);
      if (!want.includes(res.status)) {
        const why = res.status >= 500 ? ` | log: ${names.map((n) => `${n}: ${stack.output(n).split('\n').filter((l) => /error|exception|failed|"level":"(error|warn)"/i.test(l)).slice(-1).join('').slice(0, 200)}`).filter((l) => !l.endsWith(': ')).join(' / ')}` : '';
        failures.push(`${key}: wanted ${want.join('|')}, got ${res.status} ${JSON.stringify(res.json).slice(0, 120)}${why}`);
      }
      if (want.includes(res.status)) for (const [from, value] of Object.entries(fill(e.expect ?? {}, vars))) if (pick(res.json, from) !== value) failures.push(`${key}: expected ${from} = ${JSON.stringify(value)}, got ${JSON.stringify(pick(res.json, from))}`);
      for (const [name, from] of Object.entries(e.capture ?? {})) {
        const v = pick(res.json, from);
        if (typeof v === 'string' || typeof v === 'number') vars[name] = String(v);
        else if (v !== null && typeof v === 'object') vars[name] = JSON.stringify(v); // used whole, as "{raw:name}"
        else failures.push(`${key}: capture ${name} found nothing at ${from}`);
      }
    };
    const sqlStep = async (st: { sql: string; args?: string[]; capture?: Record<string, string> }) => {
      try {
        const r = await pool.query(st.sql, fill(st.args ?? [], vars));
        for (const [name, col] of Object.entries(st.capture ?? {})) if (r.rows[0]?.[col] !== undefined) vars[name] = String(r.rows[0][col]);
      } catch (err) {
        failures.push(`sql: ${String(err).slice(0, 160)}`);
      }
    };
    for (const st of contract.setup ?? []) {
      if (st.sql) await sqlStep({ sql: st.sql, args: st.args, capture: st.capture });
      else await run(`setup ${st.method} ${st.service}${st.path}`, st.service!, st.method!, st.path!, st);
    }
    for (const [key, e] of Object.entries(contract.routes)) {
      if (e.exempt) continue;
      if (e.todo || e.status === undefined) {
        failures.push(`${key}: no contract written`);
        continue;
      }
      for (const b of e.before ?? []) await sqlStep(b);
      const [method, rawPath] = key.split(' ') as [string, string];
      await run(key, service, method, rawPath, e);
    }
    expect(failures).toEqual([]);
  }, 600_000);
});
