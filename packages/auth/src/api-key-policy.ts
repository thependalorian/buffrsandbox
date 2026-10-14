// Pure rules for sandbox API keys. Policy numbers come from configuration rows
// (type_definition, domain api_key_policy), never from this file.

export type ApiKeyPolicy = { defaultExpiryDays: number; maxExpiryDays: number; rotationGraceHours: number };

export const FALLBACK_API_KEY_POLICY: ApiKeyPolicy = { defaultExpiryDays: 30, maxExpiryDays: 90, rotationGraceHours: 24 };

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export function policyFromRows(rows: { code: string; metadata: { value?: number } }[]): ApiKeyPolicy {
  const v = (code: string, fallback: number) => {
    const n = rows.find((r) => r.code === code)?.metadata?.value;
    return typeof n === "number" && n > 0 ? n : fallback;
  };
  return {
    defaultExpiryDays: v("DEFAULT_EXPIRY_DAYS", FALLBACK_API_KEY_POLICY.defaultExpiryDays),
    maxExpiryDays: v("MAX_EXPIRY_DAYS", FALLBACK_API_KEY_POLICY.maxExpiryDays),
    rotationGraceHours: v("ROTATION_GRACE_HOURS", FALLBACK_API_KEY_POLICY.rotationGraceHours),
  };
}

/** Expiry for a new key. No request gives the default. A request past the maximum is refused. */
export function resolveExpiry(now: Date, requested: string | undefined, p: ApiKeyPolicy): { expiresAt: Date } | { error: string } {
  if (!requested) return { expiresAt: new Date(now.getTime() + p.defaultExpiryDays * DAY_MS) };
  const at = new Date(requested);
  if (Number.isNaN(at.getTime()) || at.getTime() <= now.getTime()) return { error: "expires_at_invalid" };
  if (at.getTime() > now.getTime() + p.maxExpiryDays * DAY_MS) return { error: "expires_at_beyond_policy_maximum" };
  return { expiresAt: at };
}

/** The old key stays valid for the grace period only, and never longer than it already would. */
export function rotationExpiry(now: Date, currentExpiry: Date | null, p: ApiKeyPolicy): Date {
  const graceEnd = new Date(now.getTime() + p.rotationGraceHours * HOUR_MS);
  return currentExpiry && currentExpiry.getTime() < graceEnd.getTime() ? currentExpiry : graceEnd;
}

export type KeyScope = { workspaceId: string | null; datasets: string[] };

/** An unscoped key (no workspace) passes every request. A scoped key passes only its own workspace and datasets. */
export function checkScope(scope: KeyScope, req: { workspaceId?: string; dataset?: string }): { ok: true } | { ok: false; error: string } {
  if (scope.workspaceId && req.workspaceId !== scope.workspaceId) return { ok: false, error: "key_scope_workspace_mismatch" };
  if (scope.datasets.length > 0 && req.dataset && !scope.datasets.includes(req.dataset)) return { ok: false, error: "key_scope_dataset_mismatch" };
  return { ok: true };
}
