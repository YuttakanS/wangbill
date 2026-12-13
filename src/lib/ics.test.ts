import { RRule } from "rrule";
import { describe, expect, it } from "vitest";
import { daysInMonth, nthBillingDate } from "./dates";
import { buildCalendar, escapeText, foldLine, recurrenceRule } from "./ics";
import type { Cycle, Subscription } from "./types";

/** Expands our RRULE with an independent RFC 5545 implementation. */
function expand(first: string, cycle: Cycle, count: number): string[] {
  const rule = RRule.fromString(
    `DTSTART:${first.replaceAll("-", "")}T000000Z\nRRULE:${recurrenceRule({ cycle, firstBillingDate: first })};COUNT=${count}`,
  );
  return rule.all().map((d) => d.toISOString().slice(0, 10));
}

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: "11111111-1111-4111-8111-111111111111",
  name: "Netflix",
  priceSatang: 41900,
  cycle: "monthly",
  firstBillingDate: "2025-01-31",
  ...over,
});

describe("recurrenceRule", () => {
  it("uses a plain BYMONTHDAY for days 1-28", () => {
    expect(recurrenceRule({ cycle: "monthly", firstBillingDate: "2025-01-15" })).toBe("FREQ=MONTHLY;BYMONTHDAY=15");
    expect(recurrenceRule({ cycle: "monthly", firstBillingDate: "2025-01-28" })).toBe("FREQ=MONTHLY;BYMONTHDAY=28");
  });
  it("uses BYSETPOS=-1 for days 29-31 instead of a plain BYMONTHDAY=31", () => {
    expect(recurrenceRule({ cycle: "monthly", firstBillingDate: "2025-01-29" })).toBe(
      "FREQ=MONTHLY;BYMONTHDAY=28,29;BYSETPOS=-1",
    );
    expect(recurrenceRule({ cycle: "monthly", firstBillingDate: "2025-01-30" })).toBe(
      "FREQ=MONTHLY;BYMONTHDAY=28,29,30;BYSETPOS=-1",
    );
    expect(recurrenceRule({ cycle: "monthly", firstBillingDate: "2025-01-31" })).toBe(
      "FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1",
    );
  });
  it("handles yearly plans, including Feb 29", () => {
    expect(recurrenceRule({ cycle: "yearly", firstBillingDate: "2025-12-17" })).toBe("FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=17");
    expect(recurrenceRule({ cycle: "yearly", firstBillingDate: "2024-02-29" })).toBe(
      "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1",
    );
  });
  it("shows why plain BYMONTHDAY=31 is wrong: it skips short months", () => {
    const plain = RRule.fromString("DTSTART:20250131T000000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=31;COUNT=3")
      .all()
      .map((d) => d.toISOString().slice(0, 10));
    expect(plain).toEqual(["2025-01-31", "2025-03-31", "2025-05-31"]);
    expect(expand("2025-01-31", "monthly", 3)).toEqual(["2025-01-31", "2025-02-28", "2025-03-31"]);
  });
});

describe("RRULE expansion matches the app's billing dates", () => {
  it("monthly: every start day of 2023 and 2024, for 5 years", () => {
    for (const y of [2023, 2024]) {
      for (let m = 1; m <= 12; m++) {
        for (let d = 1; d <= daysInMonth(y, m); d++) {
          const first = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const expected = Array.from({ length: 60 }, (_, n) => nthBillingDate(first, "monthly", n));
          expect(expand(first, "monthly", 60), first).toEqual(expected);
        }
      }
    }
  });
  it("yearly: Feb 29 and month ends across leap years and 2100", () => {
    for (const first of ["2024-02-29", "2096-02-29", "2025-02-28", "2024-12-31", "2025-01-31", "2025-06-15"]) {
      const expected = Array.from({ length: 12 }, (_, n) => nthBillingDate(first, "yearly", n));
      expect(expand(first, "yearly", 12), first).toEqual(expected);
    }
    expect(expand("2096-02-29", "yearly", 6)).toEqual([
      "2096-02-29",
      "2097-02-28",
      "2098-02-28",
      "2099-02-28",
      "2100-02-28",
      "2101-02-28",
    ]);
  });
});

describe("escapeText", () => {
  it("escapes backslash, semicolon, comma and newlines", () => {
    expect(escapeText("a\\b;c,d\ne")).toBe("a\\\\b\\;c\\,d\\ne");
  });
});

describe("foldLine", () => {
  it("leaves short lines alone", () => {
    expect(foldLine("SUMMARY:short")).toBe("SUMMARY:short");
  });
  it("folds at 75 octets without splitting multi-byte Thai characters", () => {
    const line = `SUMMARY:${"ค่าสมาชิก".repeat(10)}`;
    const folded = foldLine(line);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    const enc = new TextEncoder();
    for (const part of parts) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    for (const part of parts.slice(1)) expect(part.startsWith(" ")).toBe(true);
    // Unfolding (remove CRLF + one space) restores the original.
    expect(folded.replace(/\r\n /g, "")).toBe(line);
  });
});

describe("buildCalendar", () => {
  const now = new Date("2026-12-13T08:00:00.123Z");

  it("produces a valid empty calendar", () => {
    const ics = buildCalendar([], now);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toContain("BEGIN:VEVENT");
  });

  it("emits one all-day recurring event with a reminder 1 day before", () => {
    const ics = buildCalendar([sub()], now);
    const unfolded = ics.replace(/\r\n /g, "");
    const lines = unfolded.split("\r\n");
    expect(lines).toContain("BEGIN:VEVENT");
    expect(lines).toContain("UID:11111111-1111-4111-8111-111111111111@wangbill");
    expect(lines).toContain("DTSTAMP:20261213T080000Z");
    expect(lines).toContain("DTSTART;VALUE=DATE:20250131");
    expect(lines).toContain("DTEND;VALUE=DATE:20250201");
    expect(lines).toContain("RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1");
    expect(lines).toContain("SUMMARY:ตัดเงิน Netflix ฿419.00");
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines).toContain("ACTION:DISPLAY");
    expect(lines).toContain("TRIGGER:-P1D");
    expect(lines).toContain("END:VALARM");
    // Every line ends with CRLF; no bare LF.
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    // DTSTART uses a date, never a UTC timestamp.
    expect(unfolded).not.toMatch(/DTSTART:.*Z/);
  });

  it("escapes user-entered names", () => {
    const ics = buildCalendar([sub({ name: "A, B; C\\D" })], now).replace(/\r\n /g, "");
    expect(ics).toContain("SUMMARY:ตัดเงิน A\\, B\\; C\\\\D ฿419.00");
  });

  it("emits one event per subscription", () => {
    const ics = buildCalendar(
      [sub(), sub({ id: "22222222-2222-4222-8222-222222222222", cycle: "yearly", firstBillingDate: "2024-02-29" })],
      now,
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1");
    expect(ics).toContain("DTEND;VALUE=DATE:20240301");
  });
});
