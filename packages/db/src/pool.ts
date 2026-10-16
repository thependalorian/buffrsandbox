import pg from "pg";
import { loadRepoEnvFile } from "./env-file.js";

let pool: pg.Pool | undefined;

function intEnv(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isInteger(v) && v >= 0 ? v : fallback;
}

/** Pool sizing and timeouts from the environment. Size `DB_POOL_MAX` as the database limit divided by the instance count. */
export function poolOptions(connectionString: string): pg.PoolConfig {
  return {
    connectionString,
    max: intEnv("DB_POOL_MAX", 10),
    idleTimeoutMillis: intEnv("DB_IDLE_TIMEOUT_MS", 30_000),
    connectionTimeoutMillis: intEnv("DB_CONNECT_TIMEOUT_MS", 10_000),
  };
}

/** Close the pool (used on shutdown). Safe to call when no pool was created. */
export async function closePool(): Promise<void> {
  const p = pool;
  pool = undefined;
  if (p) await p.end().catch(() => {});
}

/**
 * Return the process-wide connection pool, resolving `DATABASE_URL` from the
 * repository env file (`.env.local` over `.env`) when the variable is unset.
 *
 * Falls back to the docker-compose default (`buffr@localhost:5432/buffrsandbox`)
 * when no env file provides one. Creates at most one pool per process.
 * Throws in production when `DATABASE_URL` is unset, so the default is never used there.
 * Other errors surface from the first query, not from this call.
 */
export function getPool(): pg.Pool {
  if (!pool) {
    loadRepoEnvFile();
    if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL must be set in production");
    }
    const connectionString =
      process.env.DATABASE_URL ??
      "postgres://buffr:buffr@localhost:5432/buffrsandbox";
    pool = new pg.Pool(poolOptions(connectionString));
    // A query that runs too long is cancelled by the database, so one bad query cannot hold a connection for hours.
    // Set per connection with SET (not a startup option) because a pooled endpoint rejects startup options.
    const statementMs = intEnv("DB_STATEMENT_TIMEOUT_MS", 30_000);
    if (statementMs > 0) pool.on("connect", (c) => { c.query(`SET statement_timeout = ${statementMs}`).catch(() => {}); });
    // An idle client erroring (the database restarted) must not crash the process; the pool replaces it.
    pool.on("error", () => {});
  }
  return pool;
}
