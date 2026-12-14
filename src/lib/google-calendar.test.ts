import { describe, expect, it, vi } from "vitest";
import {
  GCAL_STORAGE_KEY,
  GoogleCalendarAuthError,
  buildGoogleEventPayload,
  hasEventChanged,
  isValidGoogleClientId,
  readGcalConfig,
  resolveGoogleClientId,
  syncToGoogleCalendar,
  writeGcalConfig,
  type GoogleCalendarEvent,
} from "./google-calendar";
import type { StorageLike } from "./storage";
import type { Subscription } from "./types";

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("google-calendar — payload & validation", () => {
  it("builds all-day recurring event with 09:00 day-before popup reminder and wangbillId", () => {
    const sub: Subscription = {
      id: "sub-1",
      name: "Netflix",
      priceSatang: 41900,
      cycle: "monthly",
      firstBillingDate: "2026-01-15",
    };
    const payload = buildGoogleEventPayload(sub);
    expect(payload).toEqual({
      summary: "ตัดเงิน Netflix ฿419.00",
      description: "ค่าสมาชิกรายเดือน Netflix ฿419.00",
      start: { date: "2026-01-15" },
      end: { date: "2026-01-16" },
      recurrence: ["RRULE:FREQ=MONTHLY;BYMONTHDAY=15"],
      transparency: "transparent",
      reminders: {
        useDefault: false,
        overrides: [{ method: "popup", minutes: 900 }],
      },
      extendedProperties: {
        private: { wangbillId: "sub-1" },
      },
    });
  });

  it("uses BYSETPOS=-1 for month-end and Feb 29 yearly schedules", () => {
    const endOfMonth = buildGoogleEventPayload({
      id: "sub-31",
      name: "Spotify",
      priceSatang: 13900,
      cycle: "monthly",
      firstBillingDate: "2026-01-31",
    });
    expect(endOfMonth.recurrence).toEqual(["RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1"]);

    const leapDay = buildGoogleEventPayload({
      id: "sub-feb29",
      name: "iCloud",
      priceSatang: 249900,
      cycle: "yearly",
      firstBillingDate: "2024-02-29",
    });
    expect(leapDay.recurrence).toEqual(["RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1"]);
  });

  it("detects unchanged vs modified events accurately", () => {
    const sub: Subscription = {
      id: "sub-1",
      name: "Netflix",
      priceSatang: 41900,
      cycle: "monthly",
      firstBillingDate: "2026-01-15",
    };
    const desired = buildGoogleEventPayload(sub);
    const matching: GoogleCalendarEvent = { id: "gcal-1", ...desired };
    expect(hasEventChanged(matching, desired)).toBe(false);
    expect(hasEventChanged({ ...matching, summary: "ตัดเงิน Netflix ฿349.00" }, desired)).toBe(true);
    expect(hasEventChanged({ ...matching, reminders: { useDefault: true } }, desired)).toBe(true);
  });

  it("validates Google OAuth Web Client IDs and reads from storage", () => {
    expect(isValidGoogleClientId("123456-abc.apps.googleusercontent.com")).toBe(true);
    expect(isValidGoogleClientId(".apps.googleusercontent.com")).toBe(false);
    expect(isValidGoogleClientId("not-a-client-id")).toBe(false);

    const store = memoryStorage();
    writeGcalConfig({ clientId: "123456-abc.apps.googleusercontent.com" }, store);
    expect(resolveGoogleClientId(store)).toBe("123456-abc.apps.googleusercontent.com");
  });
});

describe("google-calendar — sync engine", () => {
  const fixedNow = () => new Date("2026-12-14T10:00:00.000Z");

  it("creates Wangbill calendar on first sync, inserts events, and persists calendarId", async () => {
    const store = memoryStorage();
    const calls: Array<{ method: string; url: string }> = [];

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      calls.push({ method, url });

      if (method === "POST" && url.endsWith("/calendars")) {
        return jsonResponse({ id: "cal-new@group.calendar.google.com" });
      }
      if (method === "GET" && url.includes("/calendars/cal-new%40group.calendar.google.com/events")) {
        return jsonResponse({ items: [] });
      }
      if (method === "POST" && url.endsWith("/calendars/cal-new%40group.calendar.google.com/events")) {
        return jsonResponse({ id: "ev-created-1" });
      }
      throw new Error(`Unexpected call: ${method} ${url}`);
    });

    const subs: Subscription[] = [
      { id: "s1", name: "Netflix", priceSatang: 41900, cycle: "monthly", firstBillingDate: "2026-01-15" },
      { id: "s2", name: "YouTube", priceSatang: 15900, cycle: "monthly", firstBillingDate: "2026-06-14" },
    ];

    const result = await syncToGoogleCalendar(subs, "tok-123", {
      fetchFn: fetchMock,
      storage: store,
      now: fixedNow,
    });

    expect(result).toEqual({
      calendarId: "cal-new@group.calendar.google.com",
      created: 2,
      updated: 0,
      deleted: 0,
      unchanged: 0,
      syncedAt: "2026-12-14T10:00:00.000Z",
    });
    expect(readGcalConfig(store)).toEqual({
      calendarId: "cal-new@group.calendar.google.com",
      lastSyncedAt: "2026-12-14T10:00:00.000Z",
    });
    expect(calls.map((c) => c.method)).toEqual(["POST", "GET", "POST", "POST"]);
  });

  it("reconciles unchanged, updated, created, deleted, and duplicate events", async () => {
    const store = memoryStorage({
      [GCAL_STORAGE_KEY]: JSON.stringify({ calendarId: "cal-1" }),
    });

    const s1: Subscription = {
      id: "s1",
      name: "Netflix",
      priceSatang: 41900,
      cycle: "monthly",
      firstBillingDate: "2026-01-15",
    };
    const s2Updated: Subscription = {
      id: "s2",
      name: "Spotify",
      priceSatang: 18900,
      cycle: "monthly",
      firstBillingDate: "2026-02-01",
    };
    const s3New: Subscription = {
      id: "s3",
      name: "iCloud",
      priceSatang: 3500,
      cycle: "monthly",
      firstBillingDate: "2026-03-05",
    };

    const existingEvents: GoogleCalendarEvent[] = [
      { id: "ev-1", ...buildGoogleEventPayload(s1) },
      { id: "ev-1-dup", ...buildGoogleEventPayload(s1) },
      {
        id: "ev-2",
        ...buildGoogleEventPayload({ ...s2Updated, priceSatang: 13900 }),
      },
      {
        id: "ev-removed",
        ...buildGoogleEventPayload({
          id: "s-old",
          name: "Old",
          priceSatang: 9900,
          cycle: "monthly",
          firstBillingDate: "2025-01-01",
        }),
      },
    ];

    const deletedIds: string[] = [];
    const updatedIds: string[] = [];

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (method === "GET" && url.endsWith("/users/me/calendarList/cal-1")) {
        return jsonResponse({ id: "cal-1" });
      }
      if (method === "GET" && url.includes("/calendars/cal-1/events")) {
        return jsonResponse({ items: existingEvents });
      }
      if (method === "PUT" && url.includes("/calendars/cal-1/events/")) {
        updatedIds.push(url.split("/").pop()!);
        return jsonResponse({ id: "ev-2" });
      }
      if (method === "POST" && url.endsWith("/calendars/cal-1/events")) {
        return jsonResponse({ id: "ev-3" });
      }
      if (method === "DELETE" && url.includes("/calendars/cal-1/events/")) {
        deletedIds.push(url.split("/").pop()!);
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected call: ${method} ${url}`);
    });

    const result = await syncToGoogleCalendar([s1, s2Updated, s3New], "tok-123", {
      fetchFn: fetchMock,
      storage: store,
      now: fixedNow,
    });

    expect(result).toEqual({
      calendarId: "cal-1",
      created: 1,
      updated: 1,
      deleted: 2,
      unchanged: 1,
      syncedAt: "2026-12-14T10:00:00.000Z",
    });
    expect(updatedIds).toEqual(["ev-2"]);
    expect(deletedIds.sort()).toEqual(["ev-1-dup", "ev-removed"]);
  });

  it("recreates Wangbill calendar automatically if stored calendarId returns 404", async () => {
    const store = memoryStorage({
      [GCAL_STORAGE_KEY]: JSON.stringify({ calendarId: "cal-deleted" }),
    });

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (method === "GET" && url.endsWith("/users/me/calendarList/cal-deleted")) {
        return jsonResponse({ error: { message: "Not Found" } }, 404);
      }
      if (method === "POST" && url.endsWith("/calendars")) {
        return jsonResponse({ id: "cal-recreated" });
      }
      if (method === "GET" && url.includes("/calendars/cal-recreated/events")) {
        return jsonResponse({ items: [] });
      }
      throw new Error(`Unexpected call: ${method} ${url}`);
    });

    const result = await syncToGoogleCalendar([], "tok-123", {
      fetchFn: fetchMock,
      storage: store,
      now: fixedNow,
    });

    expect(result.calendarId).toBe("cal-recreated");
    expect(readGcalConfig(store).calendarId).toBe("cal-recreated");
  });

  it("throws GoogleCalendarAuthError on 401 unauthorized", async () => {
    const store = memoryStorage();
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { message: "Invalid Credentials" } }, 401),
    );

    await expect(
      syncToGoogleCalendar([], "expired-token", { fetchFn: fetchMock, storage: store }),
    ).rejects.toBeInstanceOf(GoogleCalendarAuthError);
  });
});
