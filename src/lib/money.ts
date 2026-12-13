/** Largest accepted price: 10,000,000 THB per cycle. */
export const MAX_PRICE_SATANG = 1_000_000_000;

// Whole part: plain digits, or correctly grouped thousands ("1,299", "12,345,678").
const BAHT_RE = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;

/**
 * Parses user input in baht ("199", "1,299.5", "49.00") into integer satang
 * without going through floating point. Returns null if invalid or out of range.
 */
export function parseBahtToSatang(input: string): number | null {
  const match = BAHT_RE.exec(input.trim());
  if (!match) return null;
  const whole = Number(match[1].replace(/,/g, ""));
  const frac = Number((match[2] ?? "").padEnd(2, "0"));
  const satang = whole * 100 + frac;
  if (!Number.isSafeInteger(satang) || satang <= 0 || satang > MAX_PRICE_SATANG) return null;
  return satang;
}

/** Satang to a plain baht string for form inputs, e.g. 19950 -> "199.50". */
export function satangToBahtInput(satang: number): string {
  const whole = Math.floor(satang / 100);
  const frac = satang % 100;
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

const thb = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** e.g. 19950 -> "฿199.50". */
export function formatSatang(satang: number): string {
  return thb.format(satang / 100);
}
