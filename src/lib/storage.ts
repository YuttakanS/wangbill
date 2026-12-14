import { parseISODate } from "./dates";
import { MAX_PRICE_SATANG } from "./money";
import type { Subscription } from "./types";
import { MAX_YEAR, MIN_YEAR, NAME_MAX, type SubscriptionInput } from "./validation";

export const STORAGE_KEY = "wangbill:subscriptions:v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const EMPTY_LIST: Subscription[] = [];

let cachedRaw: string | null | undefined = undefined;
let cachedList: Subscription[] = EMPTY_LIST;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidSubscription(value: unknown): value is Subscription {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || item.id.trim().length === 0) return false;
  if (typeof item.name !== "string") return false;
  const trimmedName = item.name.trim();
  if (trimmedName.length === 0 || trimmedName.length > NAME_MAX) return false;
  if (
    typeof item.priceSatang !== "number" ||
    !Number.isSafeInteger(item.priceSatang) ||
    item.priceSatang <= 0 ||
    item.priceSatang > MAX_PRICE_SATANG
  ) {
    return false;
  }
  if (item.cycle !== "monthly" && item.cycle !== "yearly") return false;
  if (typeof item.firstBillingDate !== "string") return false;
  const parsedDate = parseISODate(item.firstBillingDate);
  if (!parsedDate || parsedDate.y < MIN_YEAR || parsedDate.y > MAX_YEAR) return false;
  return true;
}

export function parseStoredSubscriptions(raw: string | null): Subscription[] {
  if (!raw) return EMPTY_LIST;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_LIST;
  }
  if (!Array.isArray(parsed)) return EMPTY_LIST;
  const valid: Subscription[] = [];
  for (const item of parsed) {
    if (isValidSubscription(item)) {
      valid.push({
        id: item.id,
        name: item.name.trim(),
        priceSatang: item.priceSatang,
        cycle: item.cycle,
        firstBillingDate: item.firstBillingDate,
      });
    }
  }
  return valid;
}

function readRaw(storage: StorageLike): string | null {
  try {
    return storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeList(next: Subscription[], storage?: StorageLike): void {
  const target = storage ?? defaultStorage();
  if (!target) throw new Error("localStorage is not available");
  const raw = JSON.stringify(next);
  target.setItem(STORAGE_KEY, raw);
  if (!storage) {
    cachedRaw = raw;
    cachedList = next;
  }
  notify();
}

export function listSubscriptions(storage?: StorageLike): Subscription[] {
  if (storage) {
    return parseStoredSubscriptions(readRaw(storage));
  }
  const browserStorage = defaultStorage();
  if (!browserStorage) return EMPTY_LIST;
  const raw = readRaw(browserStorage);
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  cachedList = parseStoredSubscriptions(raw);
  return cachedList;
}

export function getSubscription(id: string, storage?: StorageLike): Subscription | null {
  return listSubscriptions(storage).find((item) => item.id === id) ?? null;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSubscription(input: SubscriptionInput, storage?: StorageLike): Subscription {
  const created: Subscription = {
    id: generateId(),
    name: input.name,
    priceSatang: input.priceSatang,
    cycle: input.cycle,
    firstBillingDate: input.firstBillingDate,
  };
  const next = [...listSubscriptions(storage), created];
  writeList(next, storage);
  return created;
}

export function updateSubscription(id: string, input: SubscriptionInput, storage?: StorageLike): boolean {
  const current = listSubscriptions(storage);
  const index = current.findIndex((item) => item.id === id);
  if (index === -1) return false;
  const updated: Subscription = {
    id,
    name: input.name,
    priceSatang: input.priceSatang,
    cycle: input.cycle,
    firstBillingDate: input.firstBillingDate,
  };
  const next = current.with(index, updated);
  writeList(next, storage);
  return true;
}

export function deleteSubscription(id: string, storage?: StorageLike): boolean {
  const current = listSubscriptions(storage);
  const next = current.filter((item) => item.id !== id);
  if (next.length === current.length) return false;
  writeList(next, storage);
  return true;
}

export function subscribeSubscriptions(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
