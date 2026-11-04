import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLogger } from './logger';

describe('structured logger', () => {
  afterEach(() => vi.restoreAllMocks());

  it('writes one JSON line with the service name, level and fields', () => {
    const out = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    createLogger('demo-service').info('listening', { port: 3000 });
    const line = String(out.mock.calls[0][0]);
    expect(line.endsWith('\n')).toBe(true);
    expect(JSON.parse(line)).toMatchObject({ level: 'info', service: 'demo-service', message: 'listening', port: 3000 });
  });

  it('sends warnings and errors to standard error', () => {
    const err = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    createLogger('demo-service').error('failed', { reason: 'x' });
    createLogger('demo-service').warn('slow');
    expect(err).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(err.mock.calls[0][0]))).toMatchObject({ level: 'error', reason: 'x' });
  });
});
