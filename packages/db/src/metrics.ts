import { getPool } from "./pool.js";

const BUCKETS_MS = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

type Req = { path?: string; method?: string; headers: Record<string, string | string[] | undefined>; route?: { path?: string } };
type Res = { statusCode?: number; on: (event: string, cb: () => void) => unknown; status: (c: number) => { type: (t: string) => { send: (b: string) => unknown }; json: (b: unknown) => unknown } };

/** Per-process request counters and a latency histogram, by route pattern and status class. Route patterns, never raw paths, so label values stay few. */
export class Metrics {
  private counts = new Map<string, number>();
  private buckets = new Map<string, number[]>();
  private sums = new Map<string, number>();
  private started = Date.now();

  observe(method: string, route: string, status: number, ms: number) {
    const cls = `${Math.floor(status / 100)}xx`;
    const key = `${method}|${route}|${cls}`;
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    const rk = `${method}|${route}`;
    const b = this.buckets.get(rk) ?? new Array(BUCKETS_MS.length + 1).fill(0);
    let i = BUCKETS_MS.findIndex((u) => ms <= u);
    if (i < 0) i = BUCKETS_MS.length;
    b[i] += 1;
    this.buckets.set(rk, b);
    this.sums.set(rk, (this.sums.get(rk) ?? 0) + ms);
  }

  /** Prometheus text exposition format. */
  render(service: string, pool: { totalCount: number; idleCount: number; waitingCount: number }): string {
    const lines: string[] = [];
    lines.push("# TYPE http_requests_total counter");
    for (const [k, v] of this.counts) { const [m, r, c] = k.split("|"); lines.push(`http_requests_total{service="${service}",method="${m}",route="${r}",status_class="${c}"} ${v}`); }
    lines.push("# TYPE http_request_duration_ms histogram");
    for (const [k, b] of this.buckets) {
      const [m, r] = k.split("|");
      let cum = 0;
      b.forEach((n, i) => { cum += n; lines.push(`http_request_duration_ms_bucket{service="${service}",method="${m}",route="${r}",le="${i < BUCKETS_MS.length ? BUCKETS_MS[i] : "+Inf"}"} ${cum}`); });
      lines.push(`http_request_duration_ms_sum{service="${service}",method="${m}",route="${r}"} ${this.sums.get(k) ?? 0}`);
      lines.push(`http_request_duration_ms_count{service="${service}",method="${m}",route="${r}"} ${cum}`);
    }
    lines.push("# TYPE db_pool_connections gauge");
    lines.push(`db_pool_connections{service="${service}",state="total"} ${pool.totalCount}`);
    lines.push(`db_pool_connections{service="${service}",state="idle"} ${pool.idleCount}`);
    lines.push(`db_pool_connections{service="${service}",state="waiting"} ${pool.waitingCount}`);
    lines.push("# TYPE process_uptime_seconds gauge");
    lines.push(`process_uptime_seconds{service="${service}"} ${Math.round((Date.now() - this.started) / 1000)}`);
    lines.push(`process_resident_memory_bytes{service="${service}"} ${process.memoryUsage().rss}`);
    return lines.join("\n") + "\n";
  }
}

/**
 * Records every request and serves `GET /metrics`. The endpoint answers only a caller that presents
 * `METRICS_TOKEN` as a bearer token; with no token configured it does not exist (404). It sits before the
 * tenant check because a scraper has no organisation.
 */
export function metricsMiddleware(service: string, metrics = new Metrics()) {
  return (req: Req, res: Res, next: (err?: unknown) => void) => {
    if (req.path === "/metrics" && (req.method || "GET") === "GET") {
      const token = process.env.METRICS_TOKEN;
      const presented = String(req.headers["authorization"] || "");
      if (!token || presented !== `Bearer ${token}`) { res.status(404).json({ error: "not_found" }); return; }
      res.status(200).type("text/plain; version=0.0.4").send(metrics.render(service, getPool()));
      return;
    }
    const start = process.hrtime.bigint();
    res.on("finish", () => metrics.observe(req.method || "GET", req.route?.path ?? "unmatched", res.statusCode || 0, Number(process.hrtime.bigint() - start) / 1e6));
    next();
  };
}
