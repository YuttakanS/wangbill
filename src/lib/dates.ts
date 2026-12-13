import type { Cycle, ISODate } from "./types";

export const TIME_ZONE = "Asia/Bangkok";

interface YMD {
  y: number;
  m: number; // 1-12
  d: number; // 1-31
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function daysInMonth(y: number, m: number): number {
  // Day 0 of the next month is the last day of month m.
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Parses a strict `YYYY-MM-DD` that names a real calendar date; otherwise null. */
export function parseISODate(s: string): YMD | null {
  const match = ISO_RE.exec(s);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1900 || y > 9999 || m < 1 || m > 12) return null;
  if (d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

function mustParse(s: ISODate): YMD {
  const p = parseISODate(s);
  if (!p) throw new Error(`Invalid date: ${s}`);
  return p;
}

export function formatISODate({ y, m, d }: YMD): ISODate {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Today's calendar date in Asia/Bangkok. */
export function todayInBangkok(now: Date = new Date()): ISODate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return formatISODate({ y: get("year"), m: get("month"), d: get("day") });
}

function toDayNumber(s: ISODate): number {
  const { y, m, d } = mustParse(s);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function addDays(s: ISODate, days: number): ISODate {
  const dt = new Date((toDayNumber(s) + days) * 86_400_000);
  return formatISODate({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() });
}

/** Whole calendar days from a to b (b - a). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return toDayNumber(b) - toDayNumber(a);
}

/**
 * The n-th charge (n = 0 is the first) computed directly from the first
 * billing date. A billing day the target month lacks becomes that month's last day.
 */
export function nthBillingDate(first: ISODate, cycle: Cycle, n: number): ISODate {
  if (!Number.isInteger(n) || n < 0) throw new Error(`Invalid n: ${n}`);
  const { y, m, d } = mustParse(first);
  let ty: number;
  let tm: number;
  if (cycle === "monthly") {
    const index = m - 1 + n;
    ty = y + Math.floor(index / 12);
    tm = (index % 12) + 1;
  } else {
    ty = y + n;
    tm = m;
  }
  return formatISODate({ y: ty, m: tm, d: Math.min(d, daysInMonth(ty, tm)) });
}

/** The first charge on or after `today`. */
export function nextBillingDate(first: ISODate, cycle: Cycle, today: ISODate): ISODate {
  if (first >= today) return first;
  const f = mustParse(first);
  const t = mustParse(today);
  // Start at the charge that falls in today's month (monthly) or year (yearly).
  let n = cycle === "monthly" ? (t.y - f.y) * 12 + (t.m - f.m) : t.y - f.y;
  let candidate = nthBillingDate(first, cycle, n);
  while (candidate < today) {
    n += 1;
    candidate = nthBillingDate(first, cycle, n);
  }
  return candidate;
}

const thaiDate = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** e.g. "31 ม.ค. 2570" (Buddhist year). */
export function formatThaiDate(s: ISODate): string {
  const { y, m, d } = mustParse(s);
  return thaiDate.format(new Date(Date.UTC(y, m - 1, d)));
}
