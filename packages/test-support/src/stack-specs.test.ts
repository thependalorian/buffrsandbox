import { describe, expect, it } from 'vitest';
import { Stack } from './index';

describe('Stack service list', () => {
  it('starts a service named twice only once and still adds the audit store', () => {
    const stack = new Stack('/nowhere', [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'audit-service' }], {}) as unknown as { specs: { name: string }[] };
    expect(stack.specs.map((s) => s.name)).toEqual(['identity-service', 'audit-service']);
    const alone = new Stack('/nowhere', [{ name: 'identity-service' }], {}) as unknown as { specs: { name: string }[] };
    expect(alone.specs.map((s) => s.name)).toEqual(['identity-service', 'audit-service']);
  });
});
