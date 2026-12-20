/**
 * Poll a health URL until it answers, a deadline passes, or the caller says the process is gone.
 * Fails with the service name, the URL and the last error, never with a bare timeout.
 */
export async function waitForService(
  name: string,
  url: string,
  opts: { timeoutMs?: number; intervalMs?: number; exited?: () => string | null; tail?: () => string } = {},
): Promise<void> {
  const timeoutMs = opts.timeoutMs ?? 90_000;
  const intervalMs = opts.intervalMs ?? 250;
  const deadline = Date.now() + timeoutMs;
  let lastError = 'no attempt made';
  while (Date.now() < deadline) {
    const gone = opts.exited?.();
    if (gone) throw new Error(`${name} exited before it became healthy (${gone}); last probe: ${lastError}${withTail(opts.tail)}`);
    try {
      await fetch(url, { signal: AbortSignal.timeout(5_000) }); // a probe that never answers must fail and retry, not outlast the deadline
      return;
    } catch (e) {
      lastError = e instanceof Error ? describeError(e) : String(e);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`${name} not healthy at ${url} after ${timeoutMs} ms; last error: ${lastError}${withTail(opts.tail)}`);
}

function withTail(tail?: () => string): string {
  const t = tail?.();
  return t ? `\n--- last output ---\n${t}` : '';
}

/** Error.cause is ES2022 and not in every workspace lib target, so read it through a narrow type. */
function describeError(e: Error): string {
  const cause = (e as { cause?: unknown }).cause;
  return cause ? `${e.message} (${String((cause as Error).message ?? cause)})` : e.message;
}
