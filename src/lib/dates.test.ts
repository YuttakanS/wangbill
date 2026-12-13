import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  daysInMonth,
  formatThaiDate,
  nextBillingDate,
  nthBillingDate,
  parseISODate,
  todayInBangkok,
} from "./dates";

describe("daysInMonth", () => {
  it("handles month lengths", () => {
    expect(daysInMonth(2025, 1)).toBe(31);
    expect(daysInMonth(2025, 4)).toBe(30);
    expect(daysInMonth(2025, 12)).toBe(31);
  });
  it("handles leap-year rules", () => {
    expect(daysInMonth(2024, 2)).toBe(29); // divisible by 4
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2100, 2)).toBe(28); // century, not by 400
    expect(daysInMonth(2000, 2)).toBe(29); // divisible by 400
  });
});

describe("parseISODate", () => {
  it("accepts real dates", () => {
    expect(parseISODate("2024-02-29")).toEqual({ y: 2024, m: 2, d: 29 });
    expect(parseISODate("2025-12-31")).toEqual({ y: 2025, m: 12, d: 31 });
  });
  it("rejects impossible or malformed dates", () => {
    for (const bad of ["2025-02-29", "2100-02-29", "2025-04-31", "2025-13-01", "2025-00-10", "2025-01-00", "2025-1-5", "20250105", "", "2025-01-05T00:00:00Z", " 2025-01-05"]) {
      expect(parseISODate(bad), bad).toBeNull();
    }
  });
});

describe("nthBillingDate — monthly", () => {
  it("clamps the 31st to each month's last day without drifting", () => {
    const dates = Array.from({ length: 13 }, (_, n) => nthBillingDate("2025-01-31", "monthly", n));
    expect(dates).toEqual([
      "2025-01-31",
      "2025-02-28",
      "2025-03-31", // back to 31 after February: not chained from Feb 28
      "2025-04-30",
      "2025-05-31",
      "2025-06-30",
      "2025-07-31",
      "2025-08-31",
      "2025-09-30",
      "2025-10-31",
      "2025-11-30",
      "2025-12-31",
      "2026-01-31",
    ]);
  });
  it("uses Feb 29 in leap years for days 29-31", () => {
    expect(nthBillingDate("2024-01-31", "monthly", 1)).toBe("2024-02-29");
    expect(nthBillingDate("2024-01-30", "monthly", 1)).toBe("2024-02-29");
    expect(nthBillingDate("2024-01-29", "monthly", 1)).toBe("2024-02-29");
  });
  it("uses Feb 28 in common years for days 29-31", () => {
    expect(nthBillingDate("2025-01-29", "monthly", 1)).toBe("2025-02-28");
    expect(nthBillingDate("2025-01-30", "monthly", 1)).toBe("2025-02-28");
    expect(nthBillingDate("2099-12-31", "monthly", 2)).toBe("2100-02-28");
  });
  it("restores day 30 after February", () => {
    expect(nthBillingDate("2025-01-30", "monthly", 2)).toBe("2025-03-30");
  });
  it("leaves days 1-28 unchanged", () => {
    expect(nthBillingDate("2025-01-28", "monthly", 1)).toBe("2025-02-28");
    expect(nthBillingDate("2025-01-15", "monthly", 25)).toBe("2027-02-15");
  });
  it("rolls over years", () => {
    expect(nthBillingDate("2025-11-30", "monthly", 3)).toBe("2026-02-28");
    expect(nthBillingDate("2025-12-31", "monthly", 1)).toBe("2026-01-31");
    expect(nthBillingDate("2025-12-31", "monthly", 120)).toBe("2035-12-31");
  });
  it("matches an independent reference for every start day over 4 years", () => {
    const ref = (y: number, m: number, d: number, n: number) => {
      const t = new Date(Date.UTC(y, m - 1 + n, 1));
      const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
      return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(d, last))).toISOString().slice(0, 10);
    };
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= daysInMonth(2023, m); d++) {
        const first = `2023-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        for (let n = 0; n <= 48; n++) {
          expect(nthBillingDate(first, "monthly", n)).toBe(ref(2023, m, d, n));
        }
      }
    }
  });
});

describe("nthBillingDate — yearly", () => {
  it("moves Feb 29 to Feb 28 in common years and back in leap years", () => {
    const dates = Array.from({ length: 6 }, (_, n) => nthBillingDate("2024-02-29", "yearly", n));
    expect(dates).toEqual(["2024-02-29", "2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29", "2029-02-28"]);
  });
  it("handles the 2100 non-leap century and 2400 leap century", () => {
    expect(nthBillingDate("2096-02-29", "yearly", 4)).toBe("2100-02-28");
    expect(nthBillingDate("2096-02-29", "yearly", 8)).toBe("2104-02-29");
    expect(nthBillingDate("2396-02-29", "yearly", 4)).toBe("2400-02-29");
  });
  it("keeps other days", () => {
    expect(nthBillingDate("2025-12-31", "yearly", 3)).toBe("2028-12-31");
    expect(nthBillingDate("2025-02-28", "yearly", 3)).toBe("2028-02-28"); // not moved to 29
  });
  it("rejects invalid n", () => {
    expect(() => nthBillingDate("2025-01-01", "yearly", -1)).toThrow();
    expect(() => nthBillingDate("2025-01-01", "yearly", 1.5)).toThrow();
  });
});

describe("nextBillingDate", () => {
  it("returns the first date when it is today or in the future", () => {
    expect(nextBillingDate("2026-12-13", "monthly", "2026-12-13")).toBe("2026-12-13");
    expect(nextBillingDate("2027-03-01", "monthly", "2026-12-13")).toBe("2027-03-01");
  });
  it("counts a charge due today as next", () => {
    expect(nextBillingDate("2025-01-13", "monthly", "2026-12-13")).toBe("2026-12-13");
  });
  it("moves to next month once this month's charge has passed", () => {
    expect(nextBillingDate("2025-01-12", "monthly", "2026-12-13")).toBe("2027-01-12");
  });
  it("lands on a clamped month end", () => {
    expect(nextBillingDate("2025-01-31", "monthly", "2025-02-10")).toBe("2025-02-28");
    expect(nextBillingDate("2025-01-31", "monthly", "2025-02-28")).toBe("2025-02-28");
    expect(nextBillingDate("2025-01-31", "monthly", "2025-03-01")).toBe("2025-03-31");
    expect(nextBillingDate("2023-10-31", "monthly", "2024-02-29")).toBe("2024-02-29");
  });
  it("computes from first_billing_date, not from previous results", () => {
    // Chaining from Feb 28 would give Mar 28; the rule gives Mar 31.
    expect(nextBillingDate("2025-01-31", "monthly", "2025-03-29")).toBe("2025-03-31");
  });
  it("handles yearly cycles", () => {
    expect(nextBillingDate("2024-02-29", "yearly", "2026-12-13")).toBe("2027-02-28");
    expect(nextBillingDate("2024-02-29", "yearly", "2027-03-01")).toBe("2028-02-29");
    expect(nextBillingDate("2025-12-17", "yearly", "2026-12-13")).toBe("2026-12-17");
    expect(nextBillingDate("2025-06-01", "yearly", "2026-12-13")).toBe("2027-06-01");
  });
  it("crosses year boundaries", () => {
    expect(nextBillingDate("2025-12-31", "monthly", "2026-12-31")).toBe("2026-12-31");
    expect(nextBillingDate("2025-11-30", "monthly", "2026-12-31")).toBe("2027-01-30");
  });
  it("never returns a date before today, and the previous charge is before today", () => {
    const firsts = ["2024-01-31", "2024-02-29", "2023-03-30", "2025-05-15", "2025-08-29"];
    let today = "2025-01-01";
    for (let i = 0; i < 800; i++, today = addDays(today, 1)) {
      for (const first of firsts) {
        for (const cycle of ["monthly", "yearly"] as const) {
          const next = nextBillingDate(first, cycle, today);
          expect(next >= today).toBe(true);
          if (first < today) {
            // next must be some n-th date; the one before it must be < today.
            let n = 0;
            while (nthBillingDate(first, cycle, n) !== next) n++;
            expect(n === 0 || nthBillingDate(first, cycle, n - 1) < today).toBe(true);
          }
        }
      }
    }
  });
});

describe("todayInBangkok", () => {
  it("uses Asia/Bangkok (UTC+7), not UTC", () => {
    expect(todayInBangkok(new Date("2026-12-13T16:59:59Z"))).toBe("2026-12-13");
    expect(todayInBangkok(new Date("2026-12-13T17:00:00Z"))).toBe("2026-12-14");
    expect(todayInBangkok(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
    expect(todayInBangkok(new Date("2028-02-28T17:30:00Z"))).toBe("2028-02-29");
  });
});

describe("addDays / daysBetween", () => {
  it("crosses month, year and leap-day boundaries", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-12-13", 7)).toBe("2026-12-20");
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
    expect(daysBetween("2026-12-13", "2026-12-13")).toBe(0);
    expect(daysBetween("2026-12-13", "2027-12-13")).toBe(365);
  });
});

describe("formatThaiDate", () => {
  it("shows the Buddhist-era calendar date without timezone shift", () => {
    expect(formatThaiDate("2027-01-01")).toBe("1 ม.ค. 2570");
    expect(formatThaiDate("2026-12-31")).toBe("31 ธ.ค. 2569");
  });
});
