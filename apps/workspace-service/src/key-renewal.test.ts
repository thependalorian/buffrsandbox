import { describe, expect, it, vi } from 'vitest';
import { renewRunningKeys, resumeThenRenew } from './key-renewal';

describe('renewRunningKeys', () => {
  const running = [{ id: 'w1', org_id: 'o1' }, { id: 'w2', org_id: 'o2' }, { id: 'w3', org_id: 'o3' }];

  it('renews each running workspace for its own organisation and totals the result', async () => {
    const renew = vi.fn(async (_o: string, w: string) => (w === 'w2' ? 0 : 1));
    const warn = vi.fn();
    expect(await renewRunningKeys(running, renew, warn)).toEqual({ checked: 3, renewed: 2, failed: 0 });
    expect(renew.mock.calls).toEqual([['o1', 'w1'], ['o2', 'w2'], ['o3', 'w3']]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('counts an unreachable identity as a failure, warns once for it, and still renews the rest', async () => {
    const renew = vi.fn(async (_o: string, w: string) => (w === 'w2' ? null : 1));
    const warn = vi.fn();
    expect(await renewRunningKeys(running, renew, warn)).toEqual({ checked: 3, renewed: 2, failed: 1 });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('workspace key renewal failed', { workspace_id: 'w2' });
  });

  it('does nothing when no workspace is running', async () => {
    const renew = vi.fn();
    expect(await renewRunningKeys([], renew, vi.fn())).toEqual({ checked: 0, renewed: 0, failed: 0 });
    expect(renew).not.toHaveBeenCalled();
  });
});

describe('resumeThenRenew', () => {
  it('starts the containers before renewing the key', async () => {
    const order: string[] = [];
    const n = await resumeThenRenew(async () => { order.push('resume'); }, async () => { order.push('renew'); return 1; });
    expect(order).toEqual(['resume', 'renew']);
    expect(n).toBe(1);
  });

  it('never lets a renewal failure undo the resume', async () => {
    expect(await resumeThenRenew(async () => undefined, async () => { throw new Error('identity down'); })).toBeNull();
  });

  it('does not renew when the resume itself throws', async () => {
    const renew = vi.fn();
    await expect(resumeThenRenew(async () => { throw new Error('docker'); }, renew)).rejects.toThrow('docker');
    expect(renew).not.toHaveBeenCalled();
  });
});
