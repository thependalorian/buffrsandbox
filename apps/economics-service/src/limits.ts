/** Wallet limit and capital checks against Payment System Notice No. 2 (27 June 2025). Pure functions over configured figures. */

export type WalletLimit = { daily_transaction_limit_nad: number; second_limit_nad: number };

export type LimitFinding = { limit: 'DAILY_TRANSACTION' | 'MONTHLY_VOLUME' | 'BALANCE'; cap: number; observed: number };

/** The notice states a daily transaction limit and one further figure; that figure caps monthly volume and balance. */
export function checkWalletLimits(l: WalletLimit, o: { daily?: number; monthly?: number; balance?: number }): LimitFinding[] {
  const f: LimitFinding[] = [];
  if (o.daily != null && o.daily > l.daily_transaction_limit_nad) f.push({ limit: 'DAILY_TRANSACTION', cap: l.daily_transaction_limit_nad, observed: o.daily });
  if (o.monthly != null && o.monthly > l.second_limit_nad) f.push({ limit: 'MONTHLY_VOLUME', cap: l.second_limit_nad, observed: o.monthly });
  if (o.balance != null && o.balance > l.second_limit_nad) f.push({ limit: 'BALANCE', cap: l.second_limit_nad, observed: o.balance });
  return f;
}

export type CapitalRule = { initial_capital_nad: number; ongoing_basis: string };

/** Required capital: the initial amount at licensing; afterwards, for e-money issuers, the average of the outstanding liabilities over the previous six months (Table 1). Other categories have no ongoing requirement. */
export function capitalRequired(rule: CapitalRule, stage: 'INITIAL' | 'ONGOING', monthlyLiabilities?: number[]): number | null {
  if (stage === 'INITIAL') return rule.initial_capital_nad;
  if (rule.ongoing_basis !== 'AVERAGE_OUTSTANDING_LIABILITIES_6_MONTHS') return null;
  if (!monthlyLiabilities || monthlyLiabilities.length !== 6) throw new Error('six_monthly_liability_figures_required');
  return monthlyLiabilities.reduce((a, b) => a + b, 0) / 6;
}
