import { describe, expect, it } from 'vitest';
import { securityHeadersMiddleware } from './security-headers';

function run(req: { secure?: boolean; headers?: Record<string, string> } = {}, preset: Record<string, string> = {}) {
  const h = new Map<string, string>(Object.entries(preset).map(([k, v]) => [k.toLowerCase(), v]));
  const res = {
    setHeader: (n: string, v: string) => h.set(n.toLowerCase(), v),
    getHeader: (n: string) => h.get(n.toLowerCase()),
    removeHeader: (n: string) => h.delete(n.toLowerCase()),
  };
  let called = 0;
  securityHeadersMiddleware()({ headers: {}, ...req }, res, () => { called += 1; });
  return { h, called };
}

describe('securityHeadersMiddleware', () => {
  it('sets every fixed header and calls next once', () => {
    const { h, called } = run();
    expect(called).toBe(1);
    expect(h.get('x-content-type-options')).toBe('nosniff');
    expect(h.get('x-frame-options')).toBe('DENY');
    expect(h.get('referrer-policy')).toBe('no-referrer');
    expect(h.get('permissions-policy')).toBe('camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    expect(h.get('cross-origin-resource-policy')).toBe('same-site');
    expect(h.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'");
  });
  it('sends HSTS only over https', () => {
    expect(run().h.has('strict-transport-security')).toBe(false);
    expect(run({ headers: { 'x-forwarded-proto': 'http' } }).h.has('strict-transport-security')).toBe(false);
    expect(run({ headers: { 'x-forwarded-proto': 'https' } }).h.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
    expect(run({ secure: true }).h.has('strict-transport-security')).toBe(true);
  });
  it('removes X-Powered-By', () => {
    expect(run({}, { 'X-Powered-By': 'Express' }).h.has('x-powered-by')).toBe(false);
  });
  it('keeps a header a route set deliberately', () => {
    expect(run({}, { 'X-Frame-Options': 'SAMEORIGIN' }).h.get('x-frame-options')).toBe('SAMEORIGIN');
  });
});
