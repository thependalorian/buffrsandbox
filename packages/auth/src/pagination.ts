/**
 * Pagination for list responses (API.md section 5). A GET answer whose body has exactly one array member is
 * a list: it is sliced by `limit` (default 200, maximum 200) and `offset`, and carries `total`, `limit`, `offset`
 * and `has_more` so a client can follow the pages. Any other body passes through untouched.
 */
export const DEFAULT_PAGE_LIMIT = 200;
/** The largest page a list answer returns. */
export const MAX_PAGE_LIMIT = 200;

function intParam(raw: unknown, fallback: number, max: number): number {
  const n = Number.parseInt(String(Array.isArray(raw) ? raw[0] : raw ?? ""), 10);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, max);
}

/** Slice a list body by `limit` and `offset` and add `total`, `limit`, `offset` and `has_more`. A body that is not a list passes through unchanged. */
export function paginate(body: unknown, query: Record<string, unknown>): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;
  const record = body as Record<string, unknown>;
  const arrays = Object.keys(record).filter((k) => Array.isArray(record[k]));
  if (arrays.length !== 1 || "total" in record) return body;
  const key = arrays[0];
  const rows = record[key] as unknown[];
  const limit = Math.max(1, intParam(query.limit, DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT));
  const offset = intParam(query.offset, 0, Number.MAX_SAFE_INTEGER);
  return { ...record, [key]: rows.slice(offset, offset + limit), total: rows.length, limit, offset, has_more: offset + limit < rows.length };
}

type PagedResponse = { json?: (body: unknown) => unknown };

/** Wraps `res.json` for GET requests so list bodies are paginated. */
export function applyPagination(req: { method?: string; query?: Record<string, unknown> }, res: PagedResponse): void {
  if (req.method !== "GET" || typeof res.json !== "function") return;
  const original = res.json.bind(res);
  res.json = (body: unknown) => original(paginate(body, req.query ?? {}));
}
