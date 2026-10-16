import { createHash, randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, UnprocessableEntityException } from "@nestjs/common";
import { from, lastValueFrom, type Observable } from "rxjs";
import { getPool } from "./pool.js";

type Http = { getRequest: () => any; getResponse: () => any };
type Ctx = { switchToHttp: () => Http; getHandler: () => unknown };
type Next = { handle: () => Observable<unknown> };

const KEY = /^[A-Za-z0-9._:-]{8,128}$/;
const DEFAULT_RETENTION_HOURS = 24;
let retention: { hours: number; at: number } | undefined;

async function retentionHours(): Promise<number> {
  if (retention && Date.now() - retention.at < 60_000) return retention.hours;
  const { rows } = await getPool().query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'idempotency_policy' AND code = 'RETENTION_HOURS' AND active = true`);
  const n = Number(rows[0]?.v);
  retention = { hours: Number.isFinite(n) && n > 0 ? n : DEFAULT_RETENTION_HOURS, at: Date.now() };
  return retention.hours;
}

let required: { scopes: Set<string>; at: number } | undefined;

/** Routes that refuse a request without a key: `type_definition` domain `idempotency_required_route`, code = `service:route`. */
async function requiresKey(scope: string): Promise<boolean> {
  if (!required || Date.now() - required.at >= 60_000) {
    const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = 'idempotency_required_route' AND active = true`);
    required = { scopes: new Set(rows.map((r) => r.code as string)), at: Date.now() };
  }
  return required.scopes.has(scope);
}

/** A 2xx answer that is not an error object. The services still return some errors with status 200, and those are not remembered. */
const rememberable = (status: number, body: unknown) =>
  status >= 200 && status < 300 && !(body && typeof body === "object" && "error" in (body as object));

/**
 * Global interceptor: a POST that carries `Idempotency-Key` runs at most once per (organisation, route, key).
 * The first answer is stored and replayed on a retry, with `Idempotent-Replay: true`. The same key with a different
 * request is refused (422), and a second request that arrives while the first is still running is refused (409)
 * so the action can never run twice at once. It runs after authentication, so the organisation is the verified one.
 * A request without the header, or on a route with no organisation, is untouched.
 */
export function idempotencyInterceptor(service: string) {
  return {
    async intercept(context: Ctx, next: Next): Promise<Observable<unknown>> {
      const http = context.switchToHttp();
      const req = http.getRequest();
      const res = http.getResponse();
      const rawKey = req.headers?.["idempotency-key"];
      const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
      const org = String(req.headers?.["x-org-id"] || "");
      if (req.method !== "POST" || !org) return next.handle();
      const scope = `${service}:${req.route?.path ?? req.path}`.slice(0, 200);
      if (!key) {
        if (await requiresKey(scope)) throw new BadRequestException({ error: "idempotency_key_required", detail: "this route moves money and needs an Idempotency-Key header" });
        return next.handle();
      }
      if (!KEY.test(key)) throw new BadRequestException({ error: "invalid_idempotency_key", detail: "8 to 128 characters: letters, digits and . _ : -" });

      const hash = createHash("sha256").update(JSON.stringify({ q: req.query ?? null, p: req.params ?? null, b: req.body ?? null })).digest("hex");
      const client = await getPool().connect();
      let locked = false;
      try {
        const lock = await client.query(`SELECT pg_try_advisory_lock(hashtextextended($1, 0)) AS ok`, [`${org}|${scope}|${key}`]);
        locked = lock.rows[0].ok === true;
        if (!locked) throw new ConflictException({ error: "request_in_progress", detail: "a request with this key is still running; retry shortly" });

        const found = await client.query(
          `SELECT id, request_hash, response_status, response_body, expires_at FROM idempotency_records
            WHERE org_id = $1 AND scope = $2 AND idempotency_key = $3 AND deleted_at IS NULL`,
          [org, scope, key],
        );
        const row = found.rows[0];
        if (row && new Date(row.expires_at) > new Date()) {
          if (row.request_hash !== hash) throw new UnprocessableEntityException({ error: "idempotency_key_reused", detail: "this key was used with a different request" });
          res.setHeader("Idempotent-Replay", "true");
          await release(client, org, scope, key);
          locked = false;
          return from(Promise.resolve(row.response_body));
        }
        if (row) await client.query(`UPDATE idempotency_records SET deleted_at = now() WHERE id = $1 AND org_id = $2`, [row.id, org]);

        const httpCode = (Reflect as any).getMetadata?.("__httpCode__", context.getHandler()) ?? 201;
        return from(
          (async () => {
            try {
              const body = await lastValueFrom(next.handle(), { defaultValue: undefined });
              if (!res.headersSent && body !== undefined && rememberable(httpCode, body)) {
                const hours = await retentionHours();
                await client.query(
                  `INSERT INTO idempotency_records (id, org_id, scope, idempotency_key, request_hash, response_status, response_body, expires_at)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(hours => $8::int))`,
                  [randomUUID(), org, scope, key, hash, httpCode, JSON.stringify(body), Math.ceil(hours)],
                );
              }
              return body;
            } finally {
              await release(client, org, scope, key);
            }
          })(),
        );
      } catch (e) {
        if (locked) await release(client, org, scope, key);
        else client.release();
        throw e;
      }
    },
  };
}

async function release(client: { query: (sql: string, p?: unknown[]) => Promise<unknown>; release: () => void }, org: string, scope: string, key: string) {
  try { await client.query(`SELECT pg_advisory_unlock(hashtextextended($1, 0))`, [`${org}|${scope}|${key}`]); } finally { client.release(); }
}
