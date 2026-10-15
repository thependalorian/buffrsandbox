import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasScope, introspectToken } from './index';

afterEach(() => vi.unstubAllGlobals());

describe('hasScope', () => {
  it('matches a whole scope in a space separated list', () => {
    expect(hasScope('a b c', 'b')).toBe(true);
    expect(hasScope('ab c', 'b')).toBe(false);
    expect(hasScope(undefined, 'a')).toBe(false);
  });
});

describe('introspectToken', () => {
  it('refuses without calling anyone when there is no token', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect(await introspectToken('http://127.0.0.1:1', undefined)).toEqual({ active: false, error: 'unauthorized' });
    expect(f).not.toHaveBeenCalled();
  });

  it('forwards the bearer token and the client certificate, and reports an unreachable server as inactive', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ active: true, scope: 'x' })));
    vi.stubGlobal('fetch', f);
    expect((await introspectToken('http://127.0.0.1:1', 'Bearer t', 'CERT')).active).toBe(true);
    const headers = new Headers(f.mock.calls[0][1].headers);
    expect(headers.get('authorization')).toBe('Bearer t');
    expect(headers.get('x-client-cert')).toBe('CERT');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    expect(await introspectToken('http://127.0.0.1:1', 'Bearer t')).toEqual({ active: false, error: 'introspect_unavailable' });
  });
});
