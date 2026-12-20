/**
 * Decimal money for the sandbox. Amounts travel as decimal strings ("1234.50") and are computed in minor units as BigInt, so no
 * floating point ever touches an amount. A value that is not an exact decimal with at most the stated places is refused, which stops a
 * float such as 0.30000000000000004 reaching a ledger. Currency is checked by the caller with `sameCurrency`.
 */

export type Amount = string;

const DECIMAL = (places: number) => new RegExp(`^-?\\d+(\\.\\d{1,${places}})?$`);

/** Parses a decimal string (or an integer or short-decimal number) into minor units. Throws `invalid_amount` for anything else. */
export function toMinor(value: string | number, places = 2): bigint {
  const text = typeof value === 'number' ? (Number.isFinite(value) ? String(value) : 'NaN') : value.trim();
  if (/e/i.test(text) || !DECIMAL(places).test(text)) throw new Error('invalid_amount');
  const negative = text.startsWith('-');
  const [whole, fraction = ''] = text.replace('-', '').split('.');
  const minor = BigInt(whole) * 10n ** BigInt(places) + BigInt(fraction.padEnd(places, '0'));
  return negative ? -minor : minor;
}

/** Formats minor units as a decimal string with exactly `places` digits after the point. */
export function fromMinor(minor: bigint, places = 2): Amount {
  const negative = minor < 0n;
  const digits = (negative ? -minor : minor).toString().padStart(places + 1, '0');
  const cut = digits.length - places;
  const text = places > 0 ? `${digits.slice(0, cut)}.${digits.slice(cut)}` : digits;
  return negative ? `-${text}` : text;
}

/** Exact sum of two amounts at the given decimal places, in integer minor units. */
export const add = (a: string | number, b: string | number, places = 2): Amount => fromMinor(toMinor(a, places) + toMinor(b, places), places);
/** Exact difference of two amounts at the given decimal places, in integer minor units. */
export const sub = (a: string | number, b: string | number, places = 2): Amount => fromMinor(toMinor(a, places) - toMinor(b, places), places);
/** Exact total of a list of amounts at the given decimal places, in integer minor units. */
export const sum = (values: Array<string | number>, places = 2): Amount => fromMinor(values.reduce<bigint>((t, v) => t + toMinor(v, places), 0n), places);

/** -1, 0 or 1. */
export function compare(a: string | number, b: string | number, places = 2): -1 | 0 | 1 {
  const x = toMinor(a, places);
  const y = toMinor(b, places);
  return x < y ? -1 : x > y ? 1 : 0;
}
/** True when an amount is below zero. */
export const isNegative = (a: string | number, places = 2): boolean => toMinor(a, places) < 0n;

/**
 * Applies a percentage rate (up to four decimal places) to an amount and rounds half away from zero to the amount's places.
 * mulPercent("1000.00", "15") is "150.00".
 */
export function mulPercent(amount: string | number, ratePercent: string | number, places = 2): Amount {
  const rateScale = 4;
  const rate = toMinor(ratePercent, rateScale);
  const product = toMinor(amount, places) * rate; // scale places + rateScale
  const divisor = 10n ** BigInt(rateScale) * 100n;
  const half = divisor / 2n;
  const rounded = product >= 0n ? (product + half) / divisor : -((-product + half) / divisor);
  return fromMinor(rounded, places);
}

/** True when both currency codes are the same three-letter code. */
export const sameCurrency = (a: string, b: string): boolean => a.trim().toUpperCase() === b.trim().toUpperCase();
