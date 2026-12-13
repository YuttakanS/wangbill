import { addDays, parseISODate } from "./dates";
import { formatSatang } from "./money";
import type { ISODate, Subscription } from "./types";

// iCalendar (RFC 5545) export. Each subscription becomes one all-day
// recurring event that starts on first_billing_date, with a reminder
// one day before each charge.
//
// Month-end rule: a charge on day 29-31 falls on the last day of shorter
// months. A plain BYMONTHDAY=31 would skip those months entirely, so we use
// BYMONTHDAY=28,...,d;BYSETPOS=-1, which picks the latest of those days that
// exists in each month. Feb 29 yearly plans use the same trick within February.

const CRLF = "\r\n";

const compact = (d: ISODate) => d.replaceAll("-", "");

/** RRULE value for a subscription; matches nthBillingDate in dates.ts. */
export function recurrenceRule(sub: Pick<Subscription, "cycle" | "firstBillingDate">): string {
  const p = parseISODate(sub.firstBillingDate);
  if (!p) throw new Error(`Invalid date: ${sub.firstBillingDate}`);
  const { m, d } = p;

  const monthDays = (upTo: number) => Array.from({ length: upTo - 27 }, (_, i) => 28 + i).join(",");

  if (sub.cycle === "monthly") {
    if (d <= 28) return `FREQ=MONTHLY;BYMONTHDAY=${d}`;
    return `FREQ=MONTHLY;BYMONTHDAY=${monthDays(d)};BYSETPOS=-1`;
  }
  if (m === 2 && d === 29) return "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1";
  return `FREQ=YEARLY;BYMONTH=${m};BYMONTHDAY=${d}`;
}

/** Escapes TEXT values (RFC 5545 §3.3.11). */
export function escapeText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/** Folds a content line to at most 75 octets per line without splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > limit) {
      out.push(current);
      current = "";
      bytes = 0;
      limit = 74; // continuation lines start with a space
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join(`${CRLF} `);
}

function utcStamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

const CYCLE_TH = { monthly: "รายเดือน", yearly: "รายปี" } as const;

export function buildCalendar(subs: Subscription[], now: Date = new Date()): string {
  const stamp = utcStamp(now);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wangbill//Subscriptions//TH",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Wangbill",
    "X-WR-TIMEZONE:Asia/Bangkok",
  ];

  for (const sub of subs) {
    const price = formatSatang(sub.priceSatang);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${sub.id}@wangbill`,
      `DTSTAMP:${stamp}`,
      // All-day (floating) dates: the charge date is the same calendar day everywhere.
      `DTSTART;VALUE=DATE:${compact(sub.firstBillingDate)}`,
      `DTEND;VALUE=DATE:${compact(addDays(sub.firstBillingDate, 1))}`,
      `RRULE:${recurrenceRule(sub)}`,
      `SUMMARY:${escapeText(`ตัดเงิน ${sub.name} ${price}`)}`,
      `DESCRIPTION:${escapeText(`ค่าสมาชิก${CYCLE_TH[sub.cycle]} ${sub.name} ${price}`)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(`พรุ่งนี้ตัดเงิน ${sub.name} ${price}`)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join(CRLF) + CRLF;
}
