import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createConnection } from 'node:net';
import { join } from 'node:path';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { totpCode, totpStep } from '@buffrsandbox/auth';
import type { getPool } from '@buffrsandbox/db';

/**
 * Helpers for integration tests that run real services against the dev database.
 * `Stack` starts services with header trust off, restarts one, and stops them. The user helpers
 * create real accounts, sign them in and enrol MFA. Everything a test creates is soft deleted by
 * `retire`. Nothing here weakens a service: tests exercise the same code as production.
 */
export const NIL = '00000000-0000-4000-8000-000000000000';
export type ServiceSpec = { name: string; port: number };
export type Res = { status: number; json: any };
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

export class Stack {
  private children = new Map<string, ChildProcess>();
  /** @param root repository root. @param env extra environment for every service. */
  constructor(private root: string, private specs: ServiceSpec[], private env: Record<string, string>) {}

  port(name: string): number {
    const s = this.specs.find((x) => x.name === name);
    if (!s) throw new Error(`unknown service ${name}`);
    return s.port;
  }

  private spawnOne(spec: ServiceSpec): void {
    const env: Record<string, string | undefined> = { ...process.env, ...this.env };
    delete env.SANDBOX_ALLOW_HEADER_TRUST;
    delete env.NODE_ENV;
    this.children.set(spec.name, spawn('npx', ['tsx', 'src/main.ts'], { cwd: join(this.root, 'apps', spec.name), env: env as NodeJS.ProcessEnv, stdio: 'ignore' }));
  }

  private async waitUp(spec: ServiceSpec): Promise<void> {
    for (let i = 0; i < 90; i++) {
      if (await fetch(`http://127.0.0.1:${spec.port}/health`).then(() => true, () => false)) return;
      await sleep(1000);
    }
    throw new Error(`${spec.name} did not start on ${spec.port}`);
  }

  async start(): Promise<void> {
    for (const s of this.specs) {
      if (await portBusy(s.port)) throw new Error(`port ${s.port} (${s.name}) is already in use; stop it and re-run`);
    }
    for (const s of this.specs) this.spawnOne(s);
    for (const s of this.specs) await this.waitUp(s);
  }

  /** Kill one service and start it again, as a process restart would. */
  async restart(name: string): Promise<void> {
    const spec = this.specs.find((x) => x.name === name)!;
    this.children.get(name)?.kill();
    freePort(spec.port);
    for (let i = 0; i < 30 && (await portBusy(spec.port)); i++) await sleep(500);
    this.spawnOne(spec);
    await this.waitUp(spec);
  }

  stop(): void {
    for (const c of this.children.values()) c.kill();
    for (const s of this.specs) freePort(s.port);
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
    return { status: res.status, json };
  }
}

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

export type TestUser = { id: string; email: string; password: string; token: string; secret?: string };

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

  /** Soft delete everything this run created. */
  async retire(): Promise<void> {
    await this.pool.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = ANY($1::varchar[]) AND revoked_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE user_mfa_factors SET deleted_at = now(), status = 'REVOKED' WHERE user_id = ANY($1::varchar[]) AND deleted_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE organization_members SET deleted_at = now() WHERE user_id = ANY($1::varchar[]) AND deleted_at IS NULL`, [this.users]);
    await this.pool.query(`UPDATE api_keys SET deleted_at = now() WHERE org_id = ANY($1::varchar[]) AND deleted_at IS NULL`, [this.orgs]);
    await this.pool.query(`UPDATE users SET deleted_at = now() WHERE (id = ANY($1::varchar[]) OR email LIKE $2) AND deleted_at IS NULL`, [this.users, `test-${this.runId}-%@test.invalid`]);
    await this.pool.query(`UPDATE organizations SET deleted_at = now() WHERE (org_id = ANY($1::varchar[]) OR slug LIKE $2) AND deleted_at IS NULL`, [this.orgs, `test-${this.runId}-%`]);
  }
}
