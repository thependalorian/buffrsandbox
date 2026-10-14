import { decisionViolation, DEFAULT_STEP_UP_MINUTES } from "@buffrsandbox/auth";
import type pg from "pg";

/**
 * Check that the caller may take a regulator decision: a decision role with MFA verified inside the
 * step-up window. The window is the `mfa_policy` / `STEP_UP_WINDOW_MINUTES` configuration row.
 * Returns null to proceed, or the 403 body to send. Reads one configuration row; writes nothing.
 */
export async function decisionGate(
  pool: pg.Pool,
  headers: Record<string, string | string[] | undefined>,
): Promise<{ error: string; detail: string } | null> {
  const { rows } = await pool.query(
    `SELECT metadata->>'value' AS v FROM type_definition
     WHERE domain = 'mfa_policy' AND code = 'STEP_UP_WINDOW_MINUTES' AND active = true`,
  );
  const minutes = Number(rows[0]?.v);
  return decisionViolation(headers, Number.isFinite(minutes) ? minutes : DEFAULT_STEP_UP_MINUTES);
}
