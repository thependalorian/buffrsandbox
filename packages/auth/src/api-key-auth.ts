// Machine credentials at the edge. An API key (`bs_...`, issued by identity-service) authenticates a participant's own
// application. It is a principal with an organisation and no user and no role, so every role-gated route refuses it by
// construction. The gateway decides which route prefixes accept a key; the tenant middleware only proves the key is live.

const KEY_SHAPE = /^bs_[A-Za-z0-9_-]{20,64}$/;

/** Route prefixes a key may reach when `GATEWAY_API_KEY_PREFIXES` is unset: the participant's own workspace, data and simulated bank. Identity, regulator and operator routes are never in it. */
export const DEFAULT_API_KEY_PREFIXES = ["workspaces", "synthetic", "bank", "observation"];

/** Prefixes from a comma list. Identity can never be listed: a key must not mint or manage credentials. */
export function apiKeyPrefixes(raw: string | undefined): string[] {
  if (raw === undefined || raw.trim() === "") return DEFAULT_API_KEY_PREFIXES;
  return raw.split(",").map((s) => s.trim()).filter((s) => s && s !== "identity");
}

export type ApiKeyPrincipal = { apiKeyId: string; orgId: string; workspaceId: string | null; datasetCodes: string[]; label: string };

type Headers = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** The key presented on a request: `x-api-key`. A bearer session wins when both are sent, so the caller decides that, not this. */
export function presentedApiKey(headers: Headers): string {
  return first(headers["x-api-key"]);
}

/** Ask identity-service whether the key is live and inside its workspace and dataset scope. A key of the wrong shape never leaves the process. */
export async function verifyApiKey(opts: {
  apiKey: string;
  workspaceId?: string;
  dataset?: string;
  upstreamIdentity?: string;
}): Promise<ApiKeyPrincipal | { error: string }> {
  if (!KEY_SHAPE.test(opts.apiKey)) return { error: "invalid_or_revoked_api_key" };
  const identity = opts.upstreamIdentity || process.env.UPSTREAM_IDENTITY || "http://127.0.0.1:3001";
  try {
    const r = await fetch(`${identity}/api-keys/verify`, {
      signal: AbortSignal.timeout(10_000),
      headers: {
        "x-api-key": opts.apiKey,
        ...(opts.workspaceId ? { "x-workspace-id": opts.workspaceId } : {}),
        ...(opts.dataset ? { "x-dataset-code": opts.dataset } : {}),
      },
    });
    const d = (await r.json()) as { error?: string; api_key_id?: string; org_id?: string; workspace_id?: string | null; dataset_codes?: string[]; label?: string };
    if (!r.ok || d.error || !d.api_key_id || !d.org_id) return { error: d.error || "api_key_verification_failed" };
    return { apiKeyId: d.api_key_id, orgId: d.org_id, workspaceId: d.workspace_id ?? null, datasetCodes: d.dataset_codes ?? [], label: d.label ?? "" };
  } catch {
    return { error: "api_key_verification_unavailable" };
  }
}
