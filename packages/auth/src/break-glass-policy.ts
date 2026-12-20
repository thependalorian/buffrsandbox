// Pure rules for break-glass access. The numbers and roles come from configuration rows.

export type BreakGlassPolicy = { expiryHours: number; approverRoles: string[] };
/** The break-glass policy used when the configuration rows are missing: 8 hours, approved by an OWNER or ADMIN. */
export const FALLBACK_BREAK_GLASS_POLICY: BreakGlassPolicy = { expiryHours: 8, approverRoles: ["OWNER", "ADMIN"] };

export type Grant = { status: string; expiresAt: Date | null };

/** Build the break-glass policy (expiry hours and approver roles) from its configuration rows, with the built-in values as the fallback. */
export function breakGlassPolicyFromRows(rows: { code: string; metadata: { value?: number; roles?: string[] } }[]): BreakGlassPolicy {
  const hours = rows.find((r) => r.code === "EXPIRY_HOURS")?.metadata?.value;
  const roles = rows.find((r) => r.code === "APPROVER_ROLES")?.metadata?.roles;
  return {
    expiryHours: typeof hours === "number" && hours > 0 ? hours : FALLBACK_BREAK_GLASS_POLICY.expiryHours,
    approverRoles: Array.isArray(roles) && roles.length > 0 ? roles : FALLBACK_BREAK_GLASS_POLICY.approverRoles,
  };
}

/** The time a break-glass grant approved at `now` stops opening tenant records. */
export function grantExpiry(now: Date, p: BreakGlassPolicy): Date {
  return new Date(now.getTime() + p.expiryHours * 3_600_000);
}

/** A grant opens tenant records only while it is approved and unexpired. */
export function grantActive(g: Grant, now: Date): boolean {
  return g.status === "APPROVED" && g.expiresAt !== null && g.expiresAt.getTime() > now.getTime();
}

/** The tenant decides. The requester never approves their own request. */
export function mayDecide(requesterUserId: string, deciderUserId: string, deciderTenantRole: string | null, p: BreakGlassPolicy): { ok: true } | { ok: false; error: string } {
  if (!deciderTenantRole) return { ok: false, error: "decider_not_a_member_of_the_tenant" };
  if (requesterUserId === deciderUserId) return { ok: false, error: "requester_cannot_decide_own_request" };
  if (!p.approverRoles.includes(deciderTenantRole)) return { ok: false, error: "decider_role_not_permitted" };
  return { ok: true };
}
