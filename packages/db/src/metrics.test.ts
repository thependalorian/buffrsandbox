import { describe, expect, it } from "vitest";
import { Metrics } from "./metrics.js";

describe("metrics", () => {
  it("counts by status class and builds a cumulative latency histogram", () => {
    const m = new Metrics();
    m.observe("GET", "/a", 200, 20);
    m.observe("GET", "/a", 200, 300);
    m.observe("GET", "/a", 503, 20_000);
    const text = m.render("svc", { totalCount: 3, idleCount: 2, waitingCount: 0 });
    expect(text).toContain('http_requests_total{service="svc",method="GET",route="/a",status_class="2xx"} 2');
    expect(text).toContain('status_class="5xx"} 1');
    expect(text).toContain('le="25"} 1');
    expect(text).toContain('le="500"} 2');
    expect(text).toContain('le="+Inf"} 3');
    expect(text).toContain('http_request_duration_ms_count{service="svc",method="GET",route="/a"} 3');
    expect(text).toContain('db_pool_connections{service="svc",state="idle"} 2');
  });
});
