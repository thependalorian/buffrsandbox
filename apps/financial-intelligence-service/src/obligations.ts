/** Reporting clocks and thresholds of the Financial Intelligence Act and Regulations. Pure functions over configured figures. */

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Adds working days (Monday to Friday, excluding the given public holidays) to a date. Day zero is the date itself. */
export function addWorkingDays(from: Date, days: number, holidays: string[] = []): string {
  const hol = new Set(holidays);
  let d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let left = days;
  while (left > 0) {
    d = new Date(d.getTime() + 86_400_000);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !hol.has(ymd(d))) left--;
  }
  return ymd(d);
}

export type Thresholds = { cash: number; cashItem5: number; eftDomestic: number };

/** A cash payment received or paid out above the threshold is reported; the threshold depends on the institution's Schedule 1 item (regulation 23). */
export function cashReportRequired(amountNad: number, thresholds: Thresholds, item5: boolean): boolean {
  return amountNad > (item5 ? thresholds.cashItem5 : thresholds.cash);
}

/** Cross-border transfers are always reported; domestic ones above the threshold (regulation 32). */
export function eftReportRequired(amountNad: number, crossBorder: boolean, thresholds: Thresholds): boolean {
  return crossBorder || amountNad > thresholds.eftDomestic;
}

export type CashTx = { at: string; amount: number; account?: string };

/** Structuring: cash transactions on one account inside the window whose sum passes the threshold though each is below it (regulation 23(7) and (8)). Returns the linked groups. */
export function linkedCashGroups(txs: CashTx[], thresholdNad: number, windowHours: number): CashTx[][] {
  const byAccount = new Map<string, CashTx[]>();
  for (const t of txs.filter((x) => x.amount <= thresholdNad)) {
    const k = t.account ?? '';
    byAccount.set(k, [...(byAccount.get(k) ?? []), t]);
  }
  const out: CashTx[][] = [];
  for (const list of byAccount.values()) {
    const sorted = [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    for (let i = 0; i < sorted.length; i++) {
      const group = [sorted[i]];
      for (let j = i + 1; j < sorted.length; j++) if (Date.parse(sorted[j].at) - Date.parse(sorted[i].at) <= windowHours * 3_600_000) group.push(sorted[j]);
      if (group.length > 1 && group.reduce((s, x) => s + x.amount, 0) > thresholdNad) {
        out.push(group);
        i += group.length - 1;
      }
    }
  }
  return out;
}

/** Records are kept five years from the end of the relationship or the transaction (section 27), or longer on request. */
export function retainUntil(endDate: string, years: number): string {
  const d = new Date(`${endDate}T00:00:00Z`);
  return ymd(new Date(Date.UTC(d.getUTCFullYear() + years, d.getUTCMonth(), d.getUTCDate())));
}
