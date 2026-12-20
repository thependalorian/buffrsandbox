import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Stack } from '../../../packages/test-support/src/index';

/** Appending an audit event with a service token: a malformed event is refused with 400, never a server error. */
const TOKEN = `t-${randomBytes(12).toString('hex')}`;
const stack = new Stack(join(process.cwd(), '../..'), [{ name: 'audit-service' }], { SANDBOX_SERVICE_TOKEN: TOKEN });
const append = (body: unknown, org?: string) =>
  stack.call('audit-service', 'POST', '/events', { headers: { 'x-service-token': TOKEN, ...(org ? { 'x-org-id': org } : {}) }, body });

beforeAll(() => stack.start(), 120_000);
afterAll(() => stack.stop());

describe('audit append validation', () => {
  it('refuses an empty body and a blank event type', async () => {
    for (const body of [{}, { event_type: '' }, { event_type: '   ' }, { event_type: 7 }]) {
      const r = await append(body);
      expect(r.status, JSON.stringify(body)).toBe(400);
      expect(r.json.error).toBe('event_type_required');
    }
  }, 60_000);

  it('refuses an organisation id that is not a UUID', async () => {
    const r = await append({ event_type: 'test.event' }, 'not-a-uuid');
    expect(r.status).toBe(400);
    expect(r.json.error).toBe('org_id_invalid');
  }, 60_000);

  it('still appends a valid event', async () => {
    const r = await append({ event_type: 'test.event', payload: { n: 1 } });
    expect(r.status).toBe(201);
    expect(r.json.immutable_signature).toMatch(/^[0-9a-f]{64}$/);
  }, 60_000);
});
