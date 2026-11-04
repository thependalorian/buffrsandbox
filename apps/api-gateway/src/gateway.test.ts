import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Stack } from '../../../packages/test-support/src/index';

/** The gateway is the first system outside the originator's control: it answers health and refuses what no service owns. */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'api-gateway' }], { SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}` });

beforeAll(async () => { await stack.start(); }, 120_000);
afterAll(() => { stack.stop(); });

describe('api gateway', () => {
  it('answers health', async () => {
    expect((await stack.call('api-gateway', 'GET', '/health')).json.status).toBe('ok');
  });

  it('does not route a prefix no service owns', async () => {
    const r = await stack.call('api-gateway', 'GET', '/no-such-service/anything');
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).not.toBe(200);
  });

  it('passes nothing through to a known prefix without a live upstream or session', async () => {
    for (const prefix of ['tax', 'customs', 'e-invoicing', 'framework-register']) {
      const r = await stack.call('api-gateway', 'GET', `/${prefix}/health`);
      expect(r.status).toBeGreaterThanOrEqual(400);
    }
  });
});
