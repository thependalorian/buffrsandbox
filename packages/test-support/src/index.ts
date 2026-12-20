import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createConnection, createServer } from 'node:net';
import { join } from 'node:path';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { totpCode, totpStep } from '@buffrsandbox/auth';
import { getPool } from '@buffrsandbox/db';
import { waitForService } from './wait-for-service';
import { OutputTail } from './output-tail';

export { waitForService };

/**
 * Helpers for integration tests that run real services against the dev database.
 * `Stack` starts services with header trust off, restarts one, and stops them. The user helpers
 * create real accounts, sign them in and enrol MFA. Everything a test creates is soft deleted by
 * `retire`. Nothing here weakens a service: tests exercise the same code as production.
 */
export const NIL = '00000000-0000-4000-8000-000000000000';
/** A service to start. Without a port, a free one is chosen when the stack starts. */
export type ServiceSpec = {
  name: string;
  port?: number;
  /**
   * Start this service with SANDBOX_ALLOW_HEADER_TRUST=true. Only for flows that cannot carry a
   * session (OAuth redirects, service-to-service calls without credentials). Never used for the
   * services whose isolation a test is proving.
   */
  headerTrust?: boolean;
};
export type Res = { status: number; json: any; headers: Headers };
type Pool = ReturnType<typeof getPool>;

function portBusy(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const s = createConnection({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function freePort(port: number): void {
  try { execFileSync('sh', ['-c', `lsof -ti tcp:${port} -sTCP:LISTEN | xargs kill 2>/dev/null; true`]); } catch { /* already free */ }
}

/** Ask the operating system for a free TCP port. */
function freeEphemeralPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close(() => (addr && typeof addr === 'object' ? resolve(addr.port) : reject(new Error('no port'))));
    });
  });
}

/** A set of real services started on free ports for a test, with header trust off, calls with a session or service token, restart and stop. */
export class Stack {
  private children = new Map<string, ChildProcess>();
  private ports = new Map<string, number>();
  private tails = new Map<string, OutputTail>();
  /**
   * @param root repository root.
   * @param env extra environment for every service. A value may contain `{service-name}`, replaced by that
   *        service's port when the stack starts, so services find each other without fixed ports.
   */
  private specs: ServiceSpec[];
  private env: Record<string, string>;
  constructor(private root: string, specs: ServiceSpec[], env: Record<string, string>) {
    // Every service writes evidence before it acts (ETA s21, s24, s25; packages/db/src/evidence.ts), so every stack carries the audit store
    // and a service token unless a test sets its own (a test of an unreachable trail sets UPSTREAM_AUDIT to a dead address).
    // A service named twice (the audit service under test is also the stack's audit store) is started once: two copies would share one port.
    const unique = specs.filter((s, i) => specs.findIndex((x) => x.name === s.name) === i);
    this.specs = unique.some((s) => s.name === 'audit-service') ? unique : [...unique, { name: 'audit-service' }];
    // Defaults go into the caller's own object, so a test that sets another variable after constructing the stack still reaches the services.
    env.UPSTREAM_AUDIT ??= 'http://127.0.0.1:{audit-service}';
    env.SANDBOX_SERVICE_TOKEN ??= `t-${randomBytes(12).toString('hex')}`;
    this.env = env;
  }

  /** The last lines a service printed, with secrets replaced. For a test that wants to say why a call failed. */
  output(name: string): string {
    return this.tails.get(name)?.text() ?? '';
  }

  port(name: string): number {
    const p = this.ports.get(name);
    if (p === undefined) throw new Error(`service ${name} has no port; call start() first or check the name`);
    return p;
  }

  private resolvedEnv(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.env)) out[k] = v.replace(/\{([a-z0-9-]+)\}/g, (_m, n: string) => String(this.port(n)));
    return out;
  }

  private spawnOne(spec: ServiceSpec): void {
    const env: Record<string, string | undefined> = { ...process.env, ...this.resolvedEnv(), PORT: String(this.port(spec.name)) };
    delete env.SANDBOX_ALLOW_HEADER_TRUST;
    delete env.NODE_ENV;
    delete env.VITEST; // a service started as a real process must not take its test-mode branch (bank-simulator-service skips bootstrap under VITEST)
    if (spec.headerTrust) env.SANDBOX_ALLOW_HEADER_TRUST = 'true';
    const child = spawn('npx', ['tsx', 'src/main.ts'], { cwd: join(this.root, 'apps', spec.name), env: env as NodeJS.ProcessEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    const tail = new OutputTail(env);
    tail.attach(child.stdout, child.stderr); // draining the pipes also keeps a chatty child from blocking
    this.tails.set(spec.name, tail);
    this.children.set(spec.name, child);
  }

  private waitUp(spec: ServiceSpec): Promise<void> {
    const child = this.children.get(spec.name)!;
    return waitForService(spec.name, `http://127.0.0.1:${this.port(spec.name)}/health`, {
      exited: () => (child.exitCode !== null ? `exit code ${child.exitCode}` : child.signalCode ? `signal ${child.signalCode}` : null),
      tail: () => this.tails.get(spec.name)?.text() ?? '',
    });
  }

  async start(): Promise<void> {
    for (const s of this.specs) {
      const port = s.port ?? (await freeEphemeralPort());
      if (s.port && (await portBusy(s.port))) throw new Error(`port ${s.port} (${s.name}) is already in use; stop it and re-run`);
      this.ports.set(s.name, port);
    }
    for (const s of this.specs) this.spawnOne(s);
    for (const s of this.specs) await this.waitUp(s);
  }

  /** Kill one service and start it again, as a process restart would. */
  async restart(name: string): Promise<void> {
    const spec = this.specs.find((x) => x.name === name)!;
    this.children.get(name)?.kill();
    freePort(this.port(name));
    for (let i = 0; i < 30 && (await portBusy(this.port(name))); i++) await sleep(500);
    this.spawnOne(spec);
    await this.waitUp(spec);
  }

  stop(): void {
    for (const c of this.children.values()) c.kill();
    for (const s of this.specs) if (this.ports.has(s.name)) freePort(this.port(s.name));
  }

  async call(service: string, method: string, path: string, opts: { token?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Res> {
    const res = await fetch(`http://127.0.0.1:${this.port(service)}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...(opts.headers ?? {}) },
      body: method === 'GET' ? undefined : JSON.stringify(opts.body ?? {}),
    });
    const text = await res.text();
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = text; }
    return { status: res.status, json, headers: res.headers };
  }
}

/** A scrypt password hash in the earlier scheme, so tests exercise the rehash on sign-in. */
export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

export type TestUser = { id: string; email: string; password: string; token: string; secret?: string };

/** Creates test organisations and users in the database, signs them in, enrols MFA, and soft deletes everything it made on `retire`. */
export class Fixtures {
  readonly runId = randomBytes(4).toString('hex');
  readonly users: string[] = [];
  readonly orgs: string[] = [];
  constructor(private pool: Pool, private stack: Stack, private identity = 'identity-service') {}

  async org(tag: string): Promise<string> {
    const id = randomUUID();
    await this.pool.query(`INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator) VALUES ($1, $2, $3, 'INNOVATOR', 'ACTIVE', false)`, [id, `Test ${tag}`, `test-${this.runId}-${tag}`]);
    await this.pool.query(`INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason) VALUES ($1, $2, NULL, 'ACTIVE', 'test')`, [randomUUID(), id]);
    this.orgs.push(id);
    return id;
  }

  async user(tag: string, role: string, org: string, memberRole = 'MEMBER'): Promise<TestUser> {
    const id = randomUUID();
    const email = `test-${this.runId}-${tag}@test.invalid`;
    const password = `pw-${randomBytes(12).toString('hex')}`;
    await this.pool.query(`INSERT INTO users (id, email, display_name, role, password_hash) VALUES ($1, $2, $3, $4, $5)`, [id, email, `Test ${tag}`, role, hashPassword(password)]);
    await this.pool.query(`INSERT INTO organization_members (org_id, user_id, member_role) VALUES ($1, $2, $3)`, [org, id, memberRole]);
    this.users.push(id);
    return { id, email, password, token: '' };
  }

  async login(u: TestUser): Promise<Res> {
    const r = await this.stack.call(this.identity, 'POST', '/sessions', { body: { email: u.email, password: u.password } });
    if (r.status === 200 || r.status === 201) u.token = r.json.token;
    return r;
  }

  /** Enrol a TOTP factor and verify one code. Leaves the session MFA-verified. */
  async enrolAndVerify(u: TestUser): Promise<void> {
    const e = await this.stack.call(this.identity, 'POST', '/mfa/enroll', { token: u.token });
    if (e.status >= 300) throw new Error(`enrol failed: ${e.status} ${JSON.stringify(e.json)}`);
    u.secret = e.json.secret;
    const v = await this.stack.call(this.identity, 'POST', '/mfa/verify', { token: u.token, body: { code: totpCode(u.secret!, totpStep(Date.now())) } });
    if (v.status >= 300) throw new Error(`verify failed: ${v.status} ${JSON.stringify(v.json)}`);
  }

  /** Set the session's MFA time directly, to test the step-up window without waiting for new codes. */
  setMfaAge(u: TestUser, minutesAgo: number) {
    return this.pool.query(`UPDATE sessions SET mfa_verified_at = now() - make_interval(mins => $2::int) WHERE token_hash = encode(sha256(convert_to($1, 'UTF8')), 'hex')`, [u.token, minutesAgo]);
  }

  /** Same as setMfaAge when the token is only in an httpOnly browser cookie (look up by user). */
  setMfaAgeByUserId(userId: string, minutesAgo: number) {
    return this.pool.query(
      `UPDATE sessions SET mfa_verified_at = now() - make_interval(mins => $2::int) WHERE user_id = $1::uuid AND revoked_at IS NULL`,
      [userId, minutesAgo],
    );
  }

  /** Soft delete everything this run created. */
  async retire(): Promise<void> {
    await this.pool.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = ANY($1::uuid[]) AND revoked_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE user_mfa_factors SET deleted_at = now(), status = 'REVOKED' WHERE user_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE organization_members SET deleted_at = now() WHERE user_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE api_keys SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [this.orgs]);
    await this.pool.query(`UPDATE innovator_profile SET deleted_at = now() WHERE org_id = ANY($1::uuid[]) AND deleted_at IS NULL`, [this.orgs]);
    await this.pool.query(`UPDATE users SET deleted_at = now() WHERE (id = ANY($1::uuid[]) OR email LIKE $2) AND deleted_at IS NULL`, [this.users, `test-${this.runId}-%@test.invalid`]);
    await this.pool.query(`UPDATE organizations SET deleted_at = now() WHERE (org_id = ANY($1::uuid[]) OR slug LIKE $2) AND deleted_at IS NULL`, [this.orgs, `test-${this.runId}-%`]);
  }
}
