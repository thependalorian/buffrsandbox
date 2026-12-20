import { decisionViolation, DEFAULT_STEP_UP_MINUTES, roleViolation, stepUpViolation } from "@buffrsandbox/auth";
import type pg from "pg";

type Headers = Record<string, string | string[] | undefined>;
type Violation = { error: string; detail: string } | null;

/** The step-up window in minutes: the `mfa_policy` / `STEP_UP_WINDOW_MINUTES` configuration row, or the default when the row is missing or malformed. */
export async function stepUpWindowMinutes(pool: pg.Pool): Promise<number> {
  const { rows } = await pool.query(
    `SELECT metadata->>'value' AS v FROM type_definition
     WHERE domain = 'mfa_policy' AND code = 'STEP_UP_WINDOW_MINUTES' AND active = true`,
  );
  const minutes = Number(rows[0]?.v);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : DEFAULT_STEP_UP_MINUTES;
}

/**
 * Check that the caller may take a regulator decision: a decision role with MFA verified inside the
 * step-up window. Returns null to proceed, or the 403 body to send. Reads one configuration row; writes nothing.
 */
export async function decisionGate(pool: pg.Pool, headers: Headers): Promise<Violation> {
  return decisionViolation(headers, await stepUpWindowMinutes(pool));
}

/** The same gate for an action that is not a regulator decision: one of the listed roles, with MFA verified inside the step-up window. */
export async function roleStepUpGate(pool: pg.Pool, headers: Headers, roles: string[]): Promise<Violation> {
  return roleViolation(headers, roles) ?? stepUpViolation(headers, await stepUpWindowMinutes(pool));
}
