/**
 * Refuse unsafe production configuration at process start.
 *
 * `headerTrustAllowed` is the single switch for unauthenticated header identity:
 * it is true only when SANDBOX_ALLOW_HEADER_TRUST is exactly "true".
 * `bootViolations` lists every unsafe setting for a production environment.
 * `enforceBootGuard` throws when that list is not empty. `corsOptions` returns
 * the CORS policy for `app.enableCors`.
 * All functions read only the env object passed in. No side effects.
 */

type Env = Record<string, string | undefined>;

/** True only for local demo use. Anything other than the exact string "true" is false. */
export function headerTrustAllowed(env: Env = process.env): boolean {
  return env.SANDBOX_ALLOW_HEADER_TRUST === "true";
}

function isProduction(env: Env): boolean {
  return env.NODE_ENV === "production";
}

/** Parse CORS_ORIGINS (comma separated). Returns [] when unset. */
function corsList(env: Env): string[] {
  return (env.CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function dbUrlUsesTls(url: string): boolean {
  const mode = /[?&]sslmode=([^&]+)/.exec(url)?.[1];
  return mode === "require" || mode === "verify-ca" || mode === "verify-full";
}

/**
 * Return one message per unsafe production setting. Empty outside production.
 * `requiredEnv` names secrets the calling service cannot run without.
 */
export function bootViolations(
  env: Env = process.env,
  requiredEnv: string[] = [],
): string[] {
  if (!isProduction(env)) return [];
  const out: string[] = [];
  if (headerTrustAllowed(env)) {
    out.push("SANDBOX_ALLOW_HEADER_TRUST must not be true in production");
  }
  const origins = corsList(env);
  if (origins.length === 0 || origins.includes("*")) {
    out.push("CORS_ORIGINS must list explicit origins in production (no wildcard, not empty)");
  }
  const db = env.DATABASE_URL ?? "";
  if (!db) out.push("DATABASE_URL must be set in production (no built-in default)");
  else if (!dbUrlUsesTls(db)) out.push("DATABASE_URL must use sslmode=require or stronger in production");
  for (const name of requiredEnv) {
    if (!env[name]) out.push(`${name} must be set in production`);
  }
  return out;
}

/** Throw with every violation listed when the environment is unsafe for production. */
export function enforceBootGuard(
  service: string,
  requiredEnv: string[] = [],
  env: Env = process.env,
): void {
  const v = bootViolations(env, requiredEnv);
  if (v.length > 0) {
    throw new Error(`${service} refused to start: ${v.join("; ")}`);
  }
}

/** CORS policy: the CORS_ORIGINS allow-list when set, otherwise any origin outside production. */
export function corsOptions(env: Env = process.env): { origin: string[] | boolean } {
  const origins = corsList(env);
  return { origin: origins.length > 0 && !origins.includes("*") ? origins : !isProduction(env) };
}
