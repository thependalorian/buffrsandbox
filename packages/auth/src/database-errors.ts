/**
 * Global exception filter that turns the database errors a client can cause into client errors instead of 500s.
 * Register with `app.useGlobalFilters(new DatabaseErrorFilter())`. It has no @Catch metadata on purpose, so it
 * sees every exception; HTTP exceptions are answered exactly as Nest would answer them.
 */
type Host = { switchToHttp: () => { getResponse: () => { status: (code: number) => { json: (body: unknown) => unknown } } } };

export function databaseErrorBody(code: string | undefined): { status: number; body: { error: string } } | null {
  switch (code) {
    case "22P02": return { status: 400, body: { error: "invalid_identifier" } }; // malformed uuid or other input syntax
    case "23505": return { status: 409, body: { error: "conflict" } };
    case "23503": return { status: 409, body: { error: "reference_not_found" } };
    case "23502": return { status: 400, body: { error: "required_field_missing" } };
    case "23514": return { status: 400, body: { error: "value_not_allowed" } };
    default: return null;
  }
}

export class DatabaseErrorFilter {
  catch(exception: unknown, host: Host): void {
    const res = host.switchToHttp().getResponse();
    const e = exception as { code?: string; getStatus?: () => number; getResponse?: () => unknown; message?: string };
    if (typeof e?.getStatus === "function") {
      const body = e.getResponse?.();
      res.status(e.getStatus()).json(typeof body === "string" ? { error: "http_error", message: body } : body);
      return;
    }
    const mapped = databaseErrorBody(e?.code);
    if (mapped) {
      res.status(mapped.status).json(mapped.body);
      return;
    }
    res.status(500).json({ error: "internal_error" });
  }
}
