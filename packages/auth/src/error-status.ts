/**
 * Services answer a refused request with a body `{ error: "<code>" }`. This maps the code to the HTTP status
 * it stands for, so a client reading only the status line is never told a refusal succeeded (G-003).
 * A code with no mapping keeps the status the handler set.
 */
export function statusForErrorCode(code: string): number | null {
  if (/(^|_)not_found$/.test(code)) return 404;
  if (/^(unauthorized|invalid_credentials|invalid_or_revoked_api_key|invalid_token|invalid_client)$/.test(code)) return 401;
  if (/^(forbidden|access_denied)$|_forbidden$/.test(code)) return 403;
  if (/^(invalid_transition|invalid_state|conflict|already_[a-z_]+)$/.test(code)) return 409;
  if (/^(upstream_unavailable|upstream_[a-z_]*unavailable)$/.test(code)) return 503;
  if (/_required$|^invalid_|^missing_|_invalid$|^unsupported_/.test(code)) return 400;
  return null;
}

type JsonResponse = { statusCode?: number; status: (code: number) => unknown; json?: (body: unknown) => unknown };

/** Wraps `res.json` so a 2xx answer carrying a mapped error code is sent with the matching status. */
export function applyErrorStatus(res: JsonResponse): void {
  if (typeof res.json !== "function") return;
  const original = res.json.bind(res);
  res.json = (body: unknown) => {
    const code = body && typeof body === "object" && !Array.isArray(body) ? (body as { error?: unknown }).error : undefined;
    if (typeof code === "string" && (res.statusCode === undefined || (res.statusCode >= 200 && res.statusCode < 300))) {
      const status = statusForErrorCode(code);
      if (status) res.status(status);
    }
    return original(body);
  };
}
