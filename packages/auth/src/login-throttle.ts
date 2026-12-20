/**
 * Counts failed sign-ins per account name inside a fixed window and blocks further attempts once the limit is reached. A success clears the count.
 * The key is the typed account name, never whether the account exists, so an unknown name and a real one answer alike (PW-3).
 * Shortcut: in process memory, so the limit is per instance. Upgrade when the identity service runs as several instances (shared store).
 */
export type ThrottleState = { blocked: boolean; retryAfterSeconds: number };

/** Counts failures per key inside a window and blocks the key after the limit. `check` does not count an attempt, `recordFailure` does, `recordSuccess` clears the key. Memory is bounded by `maxKeys`. */
export class FailureThrottle {
  private windows = new Map<string, { start: number; failures: number }>();
  constructor(
    private limit = 10,
    private windowSeconds = 900,
    private now: () => number = Date.now,
    private maxKeys = 50_000,
  ) {}

  /** Whether this key may try now. Does not count an attempt. */
  check(key: string): ThrottleState {
    const w = this.windows.get(key);
    if (!w) return { blocked: false, retryAfterSeconds: 0 };
    const t = this.now();
    if (t - w.start >= this.windowSeconds * 1000) {
      this.windows.delete(key);
      return { blocked: false, retryAfterSeconds: 0 };
    }
    return w.failures >= this.limit
      ? { blocked: true, retryAfterSeconds: Math.max(1, Math.ceil((w.start + this.windowSeconds * 1000 - t) / 1000)) }
      : { blocked: false, retryAfterSeconds: 0 };
  }

  recordFailure(key: string): void {
    const t = this.now();
    let w = this.windows.get(key);
    if (!w || t - w.start >= this.windowSeconds * 1000) {
      if (this.windows.size >= this.maxKeys) this.sweep(t);
      w = { start: t, failures: 0 };
      this.windows.set(key, w);
    }
    w.failures += 1;
  }

  recordSuccess(key: string): void {
    this.windows.delete(key);
  }

  /** Drop expired windows; if the map is still full, drop the oldest half (bounded memory beats exactness). */
  private sweep(t: number): void {
    for (const [k, w] of this.windows) if (t - w.start >= this.windowSeconds * 1000) this.windows.delete(k);
    if (this.windows.size >= this.maxKeys) {
      let i = 0;
      for (const k of this.windows.keys()) {
        if (i++ >= this.maxKeys / 2) break;
        this.windows.delete(k);
      }
    }
  }
}
