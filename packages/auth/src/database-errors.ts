/**
 * Global exception filter that turns the database errors a client can cause into client errors instead of 500s.
 * Register with `app.useGlobalFilters(new DatabaseErrorFilter())`. It has no @Catch metadata on purpose, so it
 * sees every exception; HTTP exceptions are answered exactly as Nest would answer them.
 */
type Host = { switchToHttp: () => { getResponse: () => { status: (code: number) => { json: (body: unknown) => unknown } } } };

/** Map a Postgres error code to an HTTP status and error body (bad identifier, conflict, missing reference, missing field, failed check), or null when the code has no mapping. */
export function databaseErrorBody(code: string | undefined): { status: number; body: { error: string } } | null {
  switch (code) {
    case "22P02": return { status: 400, body: { error: "invalid_identifier" } }; // malformed uuid or other input syntax
    case "22001": return { status: 400, body: { error: "value_too_long" } }; // a string longer than its column
    case "22003": return { status: 400, body: { error: "value_out_of_range" } }; // a number outside its column range
    case "23505": return { status: 409, body: { error: "conflict" } };
    case "23503": return { status: 409, body: { error: "reference_not_found" } };
    case "23502": return { status: 400, body: { error: "required_field_missing" } };
    case "23514": return { status: 400, body: { error: "value_not_allowed" } };
    default: return null;
  }
}

/** Nest exception filter: keeps HTTP exceptions as they are, maps a known Postgres error code to its status and body, and answers 500 `internal_error` for anything else. */
export class DatabaseErrorFilter {
  catch(exception: unknown, host: Host): void {
    const res = host.switchToHttp().getResponse();
    const e = exception as { code?: string; getStatus?: () => number; getResponse?: () => unknown; message?: string };
    if (typeof e?.getStatus === "function") {
      const body = e.getResponse?.();
      res.status(e.getStatus()).json(typeof body === "string" ? { error: "http_error", message: body } : body);
      return;
    }
    // An upstream service that is down or has its circuit open is a 503 the caller can retry, not an internal error (see UpstreamUnavailableError).
    if ((exception as { name?: string })?.name === "UpstreamUnavailableError") {
      res.status(503).json({ error: "upstream_unavailable" });
      return;
    }
    const mapped = databaseErrorBody(e?.code);
    if (mapped) {
      res.status(mapped.status).json(mapped.body);
      return;
    }
    // An unexpected exception is logged without its message (a database message can carry values): name, code and the first stack frame say where.
    const frame = typeof (exception as { stack?: string })?.stack === "string" ? ((exception as { stack: string }).stack.split("\n")[1] ?? "").trim().slice(0, 200) : "";
    process.stderr.write(`${JSON.stringify({ ts: new Date().toISOString(), level: "error", message: "unhandled_exception", error_name: (exception as { name?: string })?.name ?? typeof exception, error_code: e?.code ?? null, frame })}\n`);
    res.status(500).json({ error: "internal_error" });
  }
}
