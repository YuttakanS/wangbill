import { addDays } from "./dates";
import { recurrenceRule } from "./ics";
import { formatSatang } from "./money";
import type { StorageLike } from "./storage";
import type { Subscription } from "./types";

export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";
export const GCAL_STORAGE_KEY = "wangbill:gcal:v1";

const CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3";
const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const REMINDER_MINUTES_BEFORE_MIDNIGHT = 900; // 09:00 AM one day before an all-day event
const CYCLE_TH = { monthly: "รายเดือน", yearly: "รายปี" } as const;

export interface GcalConfig {
  calendarId?: string;
  lastSyncedAt?: string;
  clientId?: string;
}

export interface GoogleEventPayload {
  summary: string;
  description: string;
  start: { date: string };
  end: { date: string };
  recurrence: string[];
  transparency: "transparent";
  reminders: {
    useDefault: false;
    overrides: Array<{ method: "popup"; minutes: number }>;
  };
  extendedProperties: {
    private: {
      wangbillId: string;
    };
  };
}

export interface GoogleCalendarEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
  recurrence?: string[];
  transparency?: string;
  reminders?: {
    useDefault?: boolean;
    overrides?: Array<{ method?: string; minutes?: number }>;
  };
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

export interface SyncResult {
  calendarId: string;
  created: number;
  updated: number;
  deleted: number;
  unchanged: number;
  syncedAt: string;
}

export class GoogleCalendarAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "GoogleCalendarAuthError";
    this.status = status;
  }
}

export class GoogleCalendarApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "GoogleCalendarApiError";
    this.status = status;
  }
}

// ---------- Local metadata config ----------

function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readGcalConfig(storage?: StorageLike): GcalConfig {
  const target = storage ?? defaultStorage();
  if (!target) return {};
  let raw: string | null;
  try {
    raw = target.getItem(GCAL_STORAGE_KEY);
  } catch {
    return {};
  }
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const record = parsed as Record<string, unknown>;
    const config: GcalConfig = {};
    if (typeof record.calendarId === "string" && record.calendarId.trim()) {
      config.calendarId = record.calendarId.trim();
    }
    if (typeof record.lastSyncedAt === "string" && record.lastSyncedAt.trim()) {
      config.lastSyncedAt = record.lastSyncedAt.trim();
    }
    if (typeof record.clientId === "string" && record.clientId.trim()) {
      config.clientId = record.clientId.trim();
    }
    return config;
  } catch {
    return {};
  }
}

export function writeGcalConfig(patch: Partial<GcalConfig>, storage?: StorageLike): GcalConfig {
  const target = storage ?? defaultStorage();
  const next: GcalConfig = { ...readGcalConfig(storage), ...patch };
  if (!next.calendarId) delete next.calendarId;
  if (!next.lastSyncedAt) delete next.lastSyncedAt;
  if (!next.clientId) delete next.clientId;
  if (target) {
    target.setItem(GCAL_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function clearGcalConnection(options?: { clearClientId?: boolean; storage?: StorageLike }): GcalConfig {
  clearCachedGoogleAccessToken();
  const patch: Partial<GcalConfig> = { calendarId: undefined, lastSyncedAt: undefined };
  if (options?.clearClientId) patch.clientId = undefined;
  return writeGcalConfig(patch, options?.storage);
}

export function isEnvGoogleClientId(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim());
}

export function resolveGoogleClientId(storage?: StorageLike): string | null {
  const fromEnv = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (fromEnv) return fromEnv;
  const fromStorage = readGcalConfig(storage).clientId?.trim();
  return fromStorage || null;
}

export function isValidGoogleClientId(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > ".apps.googleusercontent.com".length && trimmed.endsWith(".apps.googleusercontent.com");
}

// ---------- Event payload & diffing ----------

export function buildGoogleEventPayload(sub: Subscription): GoogleEventPayload {
  const price = formatSatang(sub.priceSatang);
  return {
    summary: `ตัดเงิน ${sub.name} ${price}`,
    description: `ค่าสมาชิก${CYCLE_TH[sub.cycle]} ${sub.name} ${price}`,
    start: { date: sub.firstBillingDate },
    end: { date: addDays(sub.firstBillingDate, 1) },
    recurrence: [`RRULE:${recurrenceRule(sub)}`],
    transparency: "transparent",
    reminders: {
      useDefault: false,
      overrides: [{ method: "popup", minutes: REMINDER_MINUTES_BEFORE_MIDNIGHT }],
    },
    extendedProperties: {
      private: { wangbillId: sub.id },
    },
  };
}

export function hasEventChanged(existing: GoogleCalendarEvent, desired: GoogleEventPayload): boolean {
  if ((existing.summary ?? "") !== desired.summary) return true;
  if ((existing.description ?? "") !== desired.description) return true;
  if (existing.start?.date !== desired.start.date) return true;
  if (existing.end?.date !== desired.end.date) return true;
  if ((existing.recurrence?.[0] ?? "") !== desired.recurrence[0]) return true;
  if ((existing.transparency ?? "opaque") !== desired.transparency) return true;
  const overrides = existing.reminders?.overrides ?? [];
  const hasDesiredReminder =
    existing.reminders?.useDefault === false &&
    overrides.length === 1 &&
    overrides[0]?.method === "popup" &&
    overrides[0]?.minutes === REMINDER_MINUTES_BEFORE_MIDNIGHT;
  return !hasDesiredReminder;
}

// ---------- Google Calendar REST v3 calls ----------

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: unknown } };
    if (typeof body?.error?.message === "string" && body.error.message.trim()) {
      return body.error.message;
    }
  } catch {
    // Ignore non-JSON error responses.
  }
  return `HTTP ${response.status}`;
}

async function calendarFetch(
  fetchFn: typeof fetch,
  accessToken: string,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetchFn(`${CALENDAR_API_BASE}${path}`, { ...init, headers });
  if (response.status === 401 || response.status === 403) {
    const detail = await readErrorMessage(response);
    throw new GoogleCalendarAuthError(detail, response.status);
  }
  return response;
}

async function ensureWangbillCalendar(
  fetchFn: typeof fetch,
  accessToken: string,
  storage?: StorageLike,
): Promise<string> {
  const existingId = readGcalConfig(storage).calendarId;
  if (existingId) {
    const check = await calendarFetch(
      fetchFn,
      accessToken,
      `/users/me/calendarList/${encodeURIComponent(existingId)}`,
    );
    if (check.ok) {
      const data = (await check.json()) as { id?: string; deleted?: boolean };
      if (data.id && !data.deleted) return data.id;
    } else if (check.status !== 404 && check.status !== 410) {
      throw new GoogleCalendarApiError(await readErrorMessage(check), check.status);
    }
  }

  const create = await calendarFetch(fetchFn, accessToken, "/calendars", {
    method: "POST",
    body: JSON.stringify({
      summary: "Wangbill",
      description: "ตารางวันตัดบัตรค่าสมาชิกจาก Wangbill",
      timeZone: "Asia/Bangkok",
    }),
  });
  if (!create.ok) {
    throw new GoogleCalendarApiError(await readErrorMessage(create), create.status);
  }
  const created = (await create.json()) as { id?: string };
  if (!created.id) {
    throw new GoogleCalendarApiError("Google Calendar did not return a calendar ID", 500);
  }
  writeGcalConfig({ calendarId: created.id }, storage);
  return created.id;
}

async function listCalendarMasterEvents(
  fetchFn: typeof fetch,
  accessToken: string,
  calendarId: string,
): Promise<GoogleCalendarEvent[]> {
  const events: GoogleCalendarEvent[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      singleEvents: "false",
      showDeleted: "false",
      maxResults: "2500",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await calendarFetch(
      fetchFn,
      accessToken,
      `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    );
    if (!res.ok) {
      throw new GoogleCalendarApiError(await readErrorMessage(res), res.status);
    }
    const page = (await res.json()) as { items?: GoogleCalendarEvent[]; nextPageToken?: string };
    for (const item of page.items ?? []) {
      if (item.status !== "cancelled") events.push(item);
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  return events;
}

export async function syncToGoogleCalendar(
  subs: Subscription[],
  accessToken: string,
  opts?: { fetchFn?: typeof fetch; storage?: StorageLike; now?: () => Date },
): Promise<SyncResult> {
  const fetchFn = opts?.fetchFn ?? fetch;
  const now = opts?.now ?? (() => new Date());
  const calendarId = await ensureWangbillCalendar(fetchFn, accessToken, opts?.storage);
  const existingEvents = await listCalendarMasterEvents(fetchFn, accessToken, calendarId);

  const byWangbillId = new Map<string, GoogleCalendarEvent>();
  const toDelete: GoogleCalendarEvent[] = [];

  for (const event of existingEvents) {
    const wangbillId = event.extendedProperties?.private?.wangbillId;
    if (!wangbillId || byWangbillId.has(wangbillId)) {
      toDelete.push(event);
    } else {
      byWangbillId.set(wangbillId, event);
    }
  }

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let deleted = 0;

  const encodedCalendarId = encodeURIComponent(calendarId);

  for (const sub of subs) {
    const payload = buildGoogleEventPayload(sub);
    const match = byWangbillId.get(sub.id);
    if (!match) {
      const res = await calendarFetch(fetchFn, accessToken, `/calendars/${encodedCalendarId}/events`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new GoogleCalendarApiError(await readErrorMessage(res), res.status);
      created += 1;
    } else {
      byWangbillId.delete(sub.id);
      if (hasEventChanged(match, payload)) {
        const res = await calendarFetch(
          fetchFn,
          accessToken,
          `/calendars/${encodedCalendarId}/events/${encodeURIComponent(match.id)}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          },
        );
        if (!res.ok) throw new GoogleCalendarApiError(await readErrorMessage(res), res.status);
        updated += 1;
      } else {
        unchanged += 1;
      }
    }
  }

  for (const orphan of byWangbillId.values()) {
    toDelete.push(orphan);
  }

  for (const event of toDelete) {
    const res = await calendarFetch(
      fetchFn,
      accessToken,
      `/calendars/${encodedCalendarId}/events/${encodeURIComponent(event.id)}`,
      { method: "DELETE" },
    );
    if (!res.ok && res.status !== 404 && res.status !== 410) {
      throw new GoogleCalendarApiError(await readErrorMessage(res), res.status);
    }
    deleted += 1;
  }

  const syncedAt = now().toISOString();
  writeGcalConfig({ calendarId, lastSyncedAt: syncedAt }, opts?.storage);

  return { calendarId, created, updated, deleted, unchanged, syncedAt };
}

// ---------- Google Identity Services (GIS) OAuth2 Token Client ----------

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
  error_description?: string;
}

interface GisErrorResponse {
  type?: string;
  message?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GisOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: GisErrorResponse) => void;
  }) => GisTokenClient;
}

interface GoogleGlobal {
  accounts?: {
    oauth2?: GisOAuth2Namespace;
  };
}

declare global {
  interface Window {
    google?: GoogleGlobal;
  }
}

let gisLoadPromise: Promise<void> | null = null;
let cachedToken: { accessToken: string; clientId: string; expiresAt: number } | null = null;

export function clearCachedGoogleAccessToken(): void {
  cachedToken = null;
}

export function hasCachedGoogleAccessToken(clientId: string): boolean {
  return Boolean(
    cachedToken && cachedToken.clientId === clientId && Date.now() < cachedToken.expiresAt - 30_000,
  );
}

export function preloadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Identity Services requires a browser environment."));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          gisLoadPromise = null;
          reject(new Error("โหลด Google Identity Services ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("โหลด Google Identity Services ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function invokeTokenPopup(
  oauth2: GisOAuth2Namespace,
  clientId: string,
  forcePrompt: boolean,
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_CALENDAR_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          const msg =
            response.error === "access_denied"
              ? "คุณยกเลิกการอนุญาตเชื่อมต่อ Google Calendar"
              : response.error_description || response.error || "ไม่สามารถขอสิทธิ์ Google Calendar ได้";
          reject(new Error(msg));
          return;
        }
        const expiresInSec = Number(response.expires_in) || 3600;
        cachedToken = {
          accessToken: response.access_token,
          clientId,
          expiresAt: Date.now() + expiresInSec * 1000,
        };
        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (err.type === "popup_closed") {
          reject(new Error("ปิดหน้าต่างเข้าสู่ระบบ Google ก่อนอนุญาตเสร็จ"));
        } else if (err.type === "popup_failed_to_open") {
          reject(new Error("เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง"));
        } else {
          reject(new Error(err.message || "เกิดข้อผิดพลาดในการเชื่อมต่อบัญชี Google"));
        }
      },
    });
    client.requestAccessToken({ prompt: forcePrompt ? "consent" : "" });
  });
}

export function requestGoogleAccessToken(
  clientId: string,
  opts?: { forcePrompt?: boolean },
): Promise<string> {
  const forcePrompt = Boolean(opts?.forcePrompt);
  if (!forcePrompt && cachedToken && cachedToken.clientId === clientId && Date.now() < cachedToken.expiresAt - 30_000) {
    return Promise.resolve(cachedToken.accessToken);
  }

  // Invoke synchronously when GIS is already preloaded so strict browser popup blockers allow the window.
  const readyOAuth2 = typeof window !== "undefined" ? window.google?.accounts?.oauth2 : undefined;
  if (readyOAuth2) {
    return invokeTokenPopup(readyOAuth2, clientId, forcePrompt);
  }

  return preloadGoogleIdentityScript().then(() => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new Error("Google Identity Services ไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง");
    }
    return invokeTokenPopup(oauth2, clientId, forcePrompt);
  });
}
