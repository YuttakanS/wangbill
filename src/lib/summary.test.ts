import { describe, expect, it } from "vitest";
import { summarize } from "./summary";
import type { Subscription } from "./types";

const sub = (id: string, priceSatang: number, cycle: Subscription["cycle"], firstBillingDate: string, name = id): Subscription => ({
  id,
  name,
  priceSatang,
  cycle,
  firstBillingDate,
});

describe("summarize — totals", () => {
  it("is zero for no subscriptions", () => {
    const s = summarize([], "2026-12-13");
    expect(s).toEqual({ items: [], dueSoon: [], monthlyTotalSatang: 0, yearlyTotalSatang: 0 });
  });
  it("divides yearly by 12 for the monthly figure and multiplies monthly by 12 for the yearly one", () => {
    const s = summarize(
      [sub("a", 41900, "monthly", "2025-03-15"), sub("b", 120000, "yearly", "2025-06-01")],
      "2026-12-13",
    );
    expect(s.monthlyTotalSatang).toBe(41900 + 10000);
    expect(s.yearlyTotalSatang).toBe(120000 + 41900 * 12);
  });
  it("rounds the yearly/12 share once on the sum, not per item", () => {
    // Three yearly plans of 100 satang: per-item rounding gives 8+8+8 = 24; sum/12 gives round(25) = 25.
    const s = summarize(
      [sub("a", 100, "yearly", "2025-01-01"), sub("b", 100, "yearly", "2025-01-01"), sub("c", 100, "yearly", "2025-01-01")],
      "2026-12-13",
    );
    expect(s.monthlyTotalSatang).toBe(25);
    expect(s.yearlyTotalSatang).toBe(300);
    expect(Number.isInteger(s.monthlyTotalSatang)).toBe(true);
  });
  it("matches the mock data figures", () => {
    const s = summarize(
      [
        sub("1", 41900, "monthly", "2025-03-15"),
        sub("2", 13900, "monthly", "2025-01-31"),
        sub("3", 15900, "monthly", "2026-06-14"),
        sub("4", 9900, "monthly", "2024-12-18"),
        sub("5", 249900, "yearly", "2024-02-29"),
        sub("6", 359900, "yearly", "2025-12-17"),
      ],
      "2026-12-13",
    );
    expect(s.monthlyTotalSatang).toBe(132417);
    expect(s.yearlyTotalSatang).toBe(1589000);
  });
});

describe("summarize — next dates and due soon", () => {
  const today = "2026-12-13";
  const subs = [
    sub("today", 100, "monthly", "2025-01-13"),
    sub("day6", 100, "monthly", "2025-01-19"),
    sub("day7", 100, "monthly", "2025-01-20"),
    sub("past", 100, "monthly", "2025-01-12"),
    sub("yearly-soon", 100, "yearly", "2025-12-17"),
    sub("future-first", 100, "monthly", "2026-12-15"),
  ];
  const s = summarize(subs, today);
  const byId = Object.fromEntries(s.items.map((i) => [i.id, i]));

  it("computes next date and days until for each item", () => {
    expect(byId.today).toMatchObject({ nextBillingDate: "2026-12-13", daysUntil: 0 });
    expect(byId.day6).toMatchObject({ nextBillingDate: "2026-12-19", daysUntil: 6 });
    expect(byId.day7).toMatchObject({ nextBillingDate: "2026-12-20", daysUntil: 7 });
    expect(byId.past).toMatchObject({ nextBillingDate: "2027-01-12", daysUntil: 30 });
    expect(byId["yearly-soon"]).toMatchObject({ nextBillingDate: "2026-12-17", daysUntil: 4 });
    expect(byId["future-first"]).toMatchObject({ nextBillingDate: "2026-12-15", daysUntil: 2 });
  });
  it("includes today through today+6, soonest first", () => {
    expect(s.dueSoon.map((i) => i.id)).toEqual(["today", "future-first", "yearly-soon", "day6"]);
  });
  it("sorts all items by next date, then by name", () => {
    expect(s.items.map((i) => i.id)).toEqual(["today", "future-first", "yearly-soon", "day6", "day7", "past"]);
    const tie = summarize([sub("x", 1, "monthly", "2025-01-20", "Zoom"), sub("y", 1, "monthly", "2025-01-20", "Apple")], today);
    expect(tie.items.map((i) => i.name)).toEqual(["Apple", "Zoom"]);
  });
  it("does not mutate the input", () => {
    const input = [sub("a", 1, "monthly", "2025-01-01")];
    const copy = structuredClone(input);
    summarize(input, today);
    expect(input).toEqual(copy);
  });
});
