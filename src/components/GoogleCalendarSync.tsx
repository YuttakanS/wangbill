"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { TIME_ZONE } from "@/lib/dates";
import {
  GoogleCalendarAuthError,
  clearCachedGoogleAccessToken,
  clearGcalConnection,
  hasCachedGoogleAccessToken,
  isEnvGoogleClientId,
  isValidGoogleClientId,
  preloadGoogleIdentityScript,
  readGcalConfig,
  requestGoogleAccessToken,
  resolveGoogleClientId,
  syncToGoogleCalendar,
  writeGcalConfig,
  type GcalConfig,
  type SyncResult,
} from "@/lib/google-calendar";
import { buildCalendar } from "@/lib/ics";
import type { Subscription } from "@/lib/types";

const syncedAtFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

function formatSyncedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return syncedAtFormatter.format(date);
}

export function GoogleCalendarSync({ subs }: { subs: Subscription[] }) {
  const envConfigured = isEnvGoogleClientId();
  const [config, setConfig] = useState<GcalConfig>(() => readGcalConfig());
  const [clientId, setClientId] = useState<string | null>(() => resolveGoogleClientId());
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftClientId, setDraftClientId] = useState(() => readGcalConfig().clientId ?? "");
  const [clientIdError, setClientIdError] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  useEffect(() => {
    if (!clientId) return;
    preloadGoogleIdentityScript().catch(() => {
      // Errors will be surfaced if the user clicks sync.
    });
  }, [clientId]);

  function openSetupDialog() {
    setDraftClientId(readGcalConfig().clientId ?? "");
    setClientIdError(null);
    dialogRef.current?.showModal();
  }

  function closeSetupDialog() {
    dialogRef.current?.close();
  }

  function handleSaveClientId(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draftClientId.trim();
    if (!isValidGoogleClientId(trimmed)) {
      setClientIdError("Client ID ต้องลงท้ายด้วย .apps.googleusercontent.com");
      return;
    }
    const next = writeGcalConfig({ clientId: trimmed });
    clearCachedGoogleAccessToken();
    setConfig(next);
    setClientId(resolveGoogleClientId());
    setClientIdError(null);
    setError(null);
    closeSetupDialog();
  }

  function handleResetConnection() {
    const next = clearGcalConnection({ clearClientId: !envConfigured });
    setConfig(next);
    setClientId(resolveGoogleClientId());
    setDraftClientId("");
    setLastResult(null);
    setError(null);
    closeSetupDialog();
  }

  async function handleSync() {
    if (!clientId) {
      openSetupDialog();
      return;
    }
    setSyncing(true);
    setError(null);
    setLastResult(null);

    const usedCachedToken = hasCachedGoogleAccessToken(clientId);

    try {
      let token = await requestGoogleAccessToken(clientId);
      try {
        const result = await syncToGoogleCalendar(subs, token);
        setConfig(readGcalConfig());
        setLastResult(result);
      } catch (err) {
        if (err instanceof GoogleCalendarAuthError && usedCachedToken) {
          clearCachedGoogleAccessToken();
          token = await requestGoogleAccessToken(clientId, { forcePrompt: true });
          const result = await syncToGoogleCalendar(subs, token);
          setConfig(readGcalConfig());
          setLastResult(result);
        } else {
          throw err;
        }
      }
    } catch (err) {
      if (err instanceof GoogleCalendarAuthError) {
        clearCachedGoogleAccessToken();
        setError("สิทธิ์เชื่อมต่อ Google Calendar หมดอายุหรือไม่เพียงพอ กรุณากดซิงก์อีกครั้ง");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("ซิงก์ Google Calendar ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      setSyncing(false);
    }
  }

  function handleExportIcs() {
    const ics = buildCalendar(subs);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wangbill.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const syncDisabled = syncing || (Boolean(clientId) && subs.length === 0 && !config.calendarId);

  return (
    <section aria-labelledby="gcal-heading" className="card-raw">
      <div className="flex items-center justify-between gap-3">
        <h3 id="gcal-heading" className="font-display text-[14px] text-black uppercase">
          Google Calendar
        </h3>
        {syncing ? (
          <span className="chip-status chip-status-default">SYNCING</span>
        ) : error ? (
          <span className="chip-status chip-status-error">ERROR</span>
        ) : !clientId ? (
          <span className="chip-status chip-status-warning">SETUP</span>
        ) : config.lastSyncedAt ? (
          <span className="chip-status chip-status-active">SYNCED</span>
        ) : (
          <span className="chip-status chip-status-default">READY</span>
        )}
      </div>

      <button
        type="button"
        onClick={handleSync}
        disabled={syncDisabled}
        className="btn btn-primary btn-md mt-4 w-full"
      >
        {!clientId ? "ตั้งค่า Google Calendar" : syncing ? "กำลังซิงก์…" : "ซิงก์ Google Calendar"}
      </button>

      {lastResult && (
        <p role="status" className="mt-3 border-[3px] border-success bg-white px-3 py-2 font-mono text-[13px] font-bold text-success">
          ซิงก์สำเร็จ · เพิ่ม {lastResult.created} · อัปเดต {lastResult.updated} · ลบ {lastResult.deleted}
          {lastResult.unchanged > 0 ? ` (คงเดิม ${lastResult.unchanged})` : ""}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 border-[3px] border-error bg-white px-3 py-2 text-[13px] font-semibold text-error">
          {error}
        </p>
      )}

      {config.lastSyncedAt && (
        <p className="helper-raw mt-2 font-mono">ซิงก์ล่าสุด: {formatSyncedAt(config.lastSyncedAt)}</p>
      )}

      <p className="helper-raw mt-2">
        สร้างและอัปเดตปฏิทินย่อยชื่อ “Wangbill” อัตโนมัติ (เพิ่ม / แก้ไข / ลบ พร้อมแจ้งเตือนก่อน 1 วัน เวลา 09:00)
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={openSetupDialog}
          className="btn-ghost font-sans text-[12px] font-bold tracking-[1px] uppercase"
        >
          {envConfigured ? "ข้อมูลการเชื่อมต่อ" : "ตั้งค่า Client ID"}
        </button>
      </div>

      {subs.length > 0 && (
        <div className="mt-4 border-t-[3px] border-black pt-4">
          <button type="button" onClick={handleExportIcs} className="btn btn-secondary btn-md w-full">
            ดาวน์โหลดไฟล์ .ics
          </button>
          <p className="helper-raw mt-2">สำหรับ Apple Calendar หรือนำเข้าไฟล์ด้วยตัวเอง</p>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="gcal-setup-title"
        className="sheet bg-white p-0 text-black"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeSetupDialog();
        }}
      >
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex shrink-0 items-center justify-between gap-4 border-b-[3px] border-black px-6 py-4">
            <h2 id="gcal-setup-title" className="font-display text-[24px] leading-[1.1] text-black">
              ตั้งค่า Google Calendar
            </h2>
            <button
              type="button"
              onClick={closeSetupDialog}
              aria-label="ปิด"
              className="btn btn-secondary btn-sm min-h-[44px] min-w-[44px] px-3"
            >
              ปิด
            </button>
          </div>

          <div className="space-y-5 overflow-y-auto px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <ol className="list-decimal space-y-3 pl-5 text-[14px] leading-[1.6] text-black">
              <li>
                เปิดใช้งาน{" "}
                <a
                  href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-link underline"
                >
                  Google Calendar API
                </a>{" "}
                ใน Google Cloud Console
              </li>
              <li>
                สร้าง OAuth 2.0 Client ID ประเภท <strong>Web application</strong> ที่หน้า{" "}
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-link underline"
                >
                  Credentials
                </a>{" "}
                แล้วเพิ่ม <strong>Authorized JavaScript origins</strong> เป็น:
                <code className="mt-1.5 block border-[3px] border-black bg-surface-sunken px-3 py-2 font-mono text-[14px] break-all select-all">
                  {origin}
                </code>
                <span className="helper-raw block">
                  (หาก OAuth Consent Screen อยู่ในโหมด Testing ให้เพิ่มอีเมลของคุณใน Test users ด้วย)
                </span>
              </li>
              <li>
                คัดลอก <strong>Client ID</strong> (ลงท้ายด้วย <code className="font-mono">.apps.googleusercontent.com</code>)
                มาวางด้านล่าง หรือตั้งค่า <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> บน Vercel
              </li>
            </ol>

            {envConfigured ? (
              <div className="border-[3px] border-success bg-white px-4 py-3 text-[14px] text-black">
                <p className="font-display text-[13px] text-success uppercase">Env Active</p>
                <p className="mt-1">กำลังใช้ Google Client ID จากตัวแปรสภาพแวดล้อม NEXT_PUBLIC_GOOGLE_CLIENT_ID</p>
              </div>
            ) : (
              <form onSubmit={handleSaveClientId} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="gcal-client-id" className="label-raw">
                    Google OAuth Client ID
                  </label>
                  <input
                    id="gcal-client-id"
                    type="text"
                    value={draftClientId}
                    onChange={(e) => {
                      setDraftClientId(e.target.value);
                      if (clientIdError) setClientIdError(null);
                    }}
                    placeholder="1234567890-xxxx.apps.googleusercontent.com"
                    aria-invalid={Boolean(clientIdError)}
                    aria-describedby={clientIdError ? "gcal-client-id-error" : undefined}
                    className="input-raw"
                  />
                  {clientIdError && (
                    <p id="gcal-client-id-error" className="error-raw">
                      {clientIdError}
                    </p>
                  )}
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={closeSetupDialog} className="btn btn-secondary btn-md flex-1">
                    ยกเลิก
                  </button>
                  <button type="submit" className="btn btn-primary btn-md flex-1">
                    บันทึก
                  </button>
                </div>
              </form>
            )}

            {(config.calendarId || (!envConfigured && config.clientId)) && (
              <div className="border-t-[3px] border-black pt-4">
                <p className="helper-raw mb-3">
                  หากต้องการผูกปฏิทิน “Wangbill” ใหม่ หรือล้างค่า Client ID ที่เก็บไว้ในเบราว์เซอร์นี้
                </p>
                <button type="button" onClick={handleResetConnection} className="btn btn-destructive btn-sm w-full">
                  {envConfigured ? "รีเซ็ตการผูกปฏิทิน" : "ล้างการตั้งค่า Google Calendar"}
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
