import { describe, expect, it } from 'vitest';
import { allowedNext, transitionAllowed } from './status-transitions.js';

const fake = (rows: Array<Record<string, unknown>>) => ({ query: async () => ({ rows }) });

describe('status transitions from configuration', () => {
  it('returns the configured next statuses', async () => {
    expect(await allowedNext(fake([{ next: ['READY', 'DESTROYED'] }]), 'workspace_status', 'SUSPENDED')).toEqual(['READY', 'DESTROYED']);
  });
  it('treats an unknown status or a missing next list as terminal', async () => {
    expect(await allowedNext(fake([]), 'workspace_status', 'NOPE')).toEqual([]);
    expect(await allowedNext(fake([{ next: null }]), 'workspace_status', 'DESTROYED')).toEqual([]);
  });
  it('allows only configured moves', async () => {
    const pool = fake([{ next: ['PUBLISHED'] }]);
    expect(await transitionAllowed(pool, 'listing_status', 'DRAFT', 'PUBLISHED')).toBe(true);
    expect(await transitionAllowed(pool, 'listing_status', 'DRAFT', 'ARCHIVED')).toBe(false);
  });
});
