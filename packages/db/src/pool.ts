import pg from "pg";

let pool: pg.Pool | undefined;

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString =
      process.env.DATABASE_URL ??
      "postgres://buffr:buffr@localhost:5432/buffrsandbox";
    pool = new pg.Pool({ connectionString });
  }
  return pool;
}
