import { describe, expect, it, vi } from "vitest";
import {
  STORAGE_KEY,
  createSubscription,
  deleteSubscription,
  getSubscription,
  listSubscriptions,
  parseStoredSubscriptions,
  subscribeSubscriptions,
  updateSubscription,
  type StorageLike,
} from "./storage";

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe("storage — CRUD", () => {
  it("starts empty and supports create, get, list, update, delete", () => {
    const store = memoryStorage();
    expect(listSubscriptions(store)).toEqual([]);

    const created = createSubscription(
      { name: "Netflix", priceSatang: 41900, cycle: "monthly", firstBillingDate: "2026-01-15" },
      store,
    );
    expect(created.id).toBeTruthy();
    expect(listSubscriptions(store)).toEqual([created]);
    expect(getSubscription(created.id, store)).toEqual(created);

    const updated = updateSubscription(
      created.id,
      { name: "Netflix Premium", priceSatang: 49900, cycle: "monthly", firstBillingDate: "2026-01-20" },
      store,
    );
    expect(updated).toBe(true);
    expect(getSubscription(created.id, store)).toEqual({
      id: created.id,
      name: "Netflix Premium",
      priceSatang: 49900,
      cycle: "monthly",
      firstBillingDate: "2026-01-20",
    });

    expect(updateSubscription("missing-id", { name: "X", priceSatang: 100, cycle: "monthly", firstBillingDate: "2026-01-01" }, store)).toBe(false);
    expect(deleteSubscription("missing-id", store)).toBe(false);
    expect(deleteSubscription(created.id, store)).toBe(true);
    expect(listSubscriptions(store)).toEqual([]);
  });

  it("notifies subscribers on create, update, and delete", () => {
    const store = memoryStorage();
    const listener = vi.fn();
    const unsubscribe = subscribeSubscriptions(listener);

    const created = createSubscription(
      { name: "Spotify", priceSatang: 13900, cycle: "monthly", firstBillingDate: "2026-03-01" },
      store,
    );
    updateSubscription(
      created.id,
      { name: "Spotify Duo", priceSatang: 18900, cycle: "monthly", firstBillingDate: "2026-03-01" },
      store,
    );
    deleteSubscription(created.id, store);

    unsubscribe();
    createSubscription(
      { name: "iCloud", priceSatang: 3500, cycle: "monthly", firstBillingDate: "2026-03-05" },
      store,
    );

    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe("storage — resilience", () => {
  it("returns empty array for corrupted JSON or non-array values", () => {
    expect(parseStoredSubscriptions(null)).toEqual([]);
    expect(parseStoredSubscriptions("{not-json")).toEqual([]);
    expect(parseStoredSubscriptions('{"foo":"bar"}')).toEqual([]);
  });

  it("drops malformed entries while keeping valid subscriptions", () => {
    const store = memoryStorage({
      [STORAGE_KEY]: JSON.stringify([
        { id: "ok", name: "  YouTube  ", priceSatang: 15900, cycle: "monthly", firstBillingDate: "2026-06-14" },
        { id: "", name: "Missing ID", priceSatang: 1000, cycle: "monthly", firstBillingDate: "2026-06-14" },
        { id: "bad-price", name: "Zero", priceSatang: 0, cycle: "monthly", firstBillingDate: "2026-06-14" },
        { id: "bad-cycle", name: "Weekly", priceSatang: 1000, cycle: "weekly", firstBillingDate: "2026-06-14" },
        { id: "bad-date", name: "Invalid Date", priceSatang: 1000, cycle: "monthly", firstBillingDate: "2026-02-30" },
      ]),
    });

    expect(listSubscriptions(store)).toEqual([
      { id: "ok", name: "YouTube", priceSatang: 15900, cycle: "monthly", firstBillingDate: "2026-06-14" },
    ]);
  });
});
