import { describe, expect, it } from "vitest";
import { parseSubscriptionForm } from "./validation";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("parseSubscriptionForm", () => {
  it("accepts a valid form and converts price to satang", () => {
    const r = parseSubscriptionForm(
      form({ name: "  Netflix ", price: "419.50", cycle: "monthly", firstBillingDate: "2025-01-31" }),
    );
    expect(r).toEqual({
      ok: true,
      data: { name: "Netflix", priceSatang: 41950, cycle: "monthly", firstBillingDate: "2025-01-31" },
    });
  });
  it("reports every invalid field in Thai", () => {
    const r = parseSubscriptionForm(form({ name: "  ", price: "abc", cycle: "weekly", firstBillingDate: "2025-02-30" }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["cycle", "firstBillingDate", "name", "price"]);
    for (const msg of Object.values(r.errors)) expect(msg).toMatch(/[฀-๿]/);
  });
  it("rejects missing fields and an over-long name", () => {
    expect(parseSubscriptionForm(new FormData()).ok).toBe(false);
    const r = parseSubscriptionForm(form({ name: "x".repeat(101), price: "1", cycle: "yearly", firstBillingDate: "2024-02-29" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(["name"]);
  });
  it("rejects first billing years outside 2000-2100", () => {
    const base = { name: "A", price: "1", cycle: "monthly" };
    expect(parseSubscriptionForm(form({ ...base, firstBillingDate: "1999-12-31" })).ok).toBe(false);
    expect(parseSubscriptionForm(form({ ...base, firstBillingDate: "2101-01-01" })).ok).toBe(false);
    expect(parseSubscriptionForm(form({ ...base, firstBillingDate: "2000-01-01" })).ok).toBe(true);
    expect(parseSubscriptionForm(form({ ...base, firstBillingDate: "2100-12-31" })).ok).toBe(true);
  });
});
