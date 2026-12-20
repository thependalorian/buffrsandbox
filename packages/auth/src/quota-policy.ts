// Pure quota rules for workspace usage. Limits come from configuration rows.

export type QuotaMetric = { code: string; limit: number; period: "DAY" | "LIFETIME"; unit: string; warnPercent: number };
export type QuotaState = "OK" | "WARN" | "EXCEEDED";

/** Build a quota metric from its configuration row: limit (unlimited when absent), period (DAY or LIFETIME), unit and warning percent. */
export function metricFromRow(row: { code: string; metadata: { limit?: number; period?: string; unit?: string; warn_percent?: number } }): QuotaMetric {
  const m = row.metadata || {};
  return {
    code: row.code,
    limit: typeof m.limit === "number" && m.limit > 0 ? m.limit : Number.POSITIVE_INFINITY,
    period: m.period === "DAY" ? "DAY" : "LIFETIME",
    unit: m.unit || "",
    warnPercent: typeof m.warn_percent === "number" ? m.warn_percent : 80,
  };
}

/** OK, WARN (at or past the warning percent of the limit) or EXCEEDED (over the limit) for the amount used. */
export function quotaState(used: number, metric: QuotaMetric): QuotaState {
  if (used > metric.limit) return "EXCEEDED";
  if (used >= (metric.limit * metric.warnPercent) / 100) return "WARN";
  return "OK";
}

/** Whether recording `quantity` more would take the metric past its limit. A refusal records nothing. */
export function wouldExceed(used: number, quantity: number, metric: QuotaMetric): boolean {
  return used + quantity > metric.limit;
}

/** Start of the window a metric is counted over. Lifetime metrics count from the beginning. */
export function windowStart(now: Date, metric: QuotaMetric): Date {
  return metric.period === "DAY" ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) : new Date(0);
}
