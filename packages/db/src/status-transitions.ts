/**
 * Allowed status transitions live in configuration, not in service code: the rows of a type_definition domain carry
 * `metadata.next`, the codes a status may move to. A service asks here instead of holding its own map (Wiebe: fixed lists are data).
 */
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }> };

/** The statuses `from` may move to in `domain`; an unknown or terminal status gives an empty list. */
export async function allowedNext(pool: Queryable, domain: string, from: string): Promise<string[]> {
  const { rows } = await pool.query(
    `SELECT metadata->'next' AS next FROM type_definition WHERE domain = $1 AND code = $2 AND active = true`,
    [domain, from],
  );
  const next = rows[0]?.next;
  return Array.isArray(next) ? next.map(String) : [];
}

/** True when the move from `from` to `to` is configured for `domain`. */
export async function transitionAllowed(pool: Queryable, domain: string, from: string, to: string): Promise<boolean> {
  return (await allowedNext(pool, domain, from)).includes(to);
}
