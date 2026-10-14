/**
 * Poll a health URL until it answers, a deadline passes, or the caller says the process is gone.
 * Fails with the service name, the URL and the last error, never with a bare timeout.
 */
export async function waitForService(
  name: string,
  url: string,
  opts: { timeoutMs?: number; intervalMs?: number; exited?: () => string | null } = {},
): Promise<void> {
  const timeoutMs = opts.timeoutMs ?? 90_000;
  const intervalMs = opts.intervalMs ?? 250;
  const deadline = Date.now() + timeoutMs;
  let lastError = 'no attempt made';
  while (Date.now() < deadline) {
    const gone = opts.exited?.();
    if (gone) throw new Error(`${name} exited before it became healthy (${gone}); last probe: ${lastError}`);
    try {
      await fetch(url);
      return;
    } catch (e) {
      lastError = e instanceof Error ? `${e.message}${e.cause ? ` (${String((e.cause as Error).message ?? e.cause)})` : ''}` : String(e);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`${name} not healthy at ${url} after ${timeoutMs} ms; last error: ${lastError}`);
}
