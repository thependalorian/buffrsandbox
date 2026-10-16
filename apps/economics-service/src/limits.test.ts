import { describe, expect, it } from 'vitest';
import { capitalRequired, checkWalletLimits } from './limits';

describe('Payment System Notice No. 2 checks', () => {
  const lite = { daily_transaction_limit_nad: 10000, second_limit_nad: 10000 };
  const full = { daily_transaction_limit_nad: 20000, second_limit_nad: 50000 };

  it('flags each limit that is exceeded and none at the cap', () => {
    expect(checkWalletLimits(lite, { daily: 10000, monthly: 10000, balance: 10000 })).toEqual([]);
    expect(checkWalletLimits(lite, { daily: 10000.01 }).map((f) => f.limit)).toEqual(['DAILY_TRANSACTION']);
    expect(checkWalletLimits(full, { daily: 5000, monthly: 50001, balance: 60000 }).map((f) => f.limit)).toEqual(['MONTHLY_VOLUME', 'BALANCE']);
  });

  it('requires the initial capital at licensing and the six-month average liabilities afterwards', () => {
    const issuer = { initial_capital_nad: 1500000, ongoing_basis: 'AVERAGE_OUTSTANDING_LIABILITIES_6_MONTHS' };
    expect(capitalRequired(issuer, 'INITIAL')).toBe(1500000);
    expect(capitalRequired(issuer, 'ONGOING', [100, 200, 300, 400, 500, 600])).toBe(350);
    expect(() => capitalRequired(issuer, 'ONGOING', [1])).toThrow();
    expect(capitalRequired({ initial_capital_nad: 1000000, ongoing_basis: 'NOT_APPLICABLE' }, 'ONGOING')).toBeNull();
  });
});
