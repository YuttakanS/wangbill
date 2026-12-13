"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center px-4">
      <div role="alert" className="w-full rounded-card bg-white p-8 text-center shadow-card ring-1 ring-slate-200/70">
        <div aria-hidden className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-700">
          <svg viewBox="0 0 20 20" className="size-6" fill="currentColor">
            <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm-.75 4.5h1.5v5h-1.5v-5zm0 6.5h1.5v1.5h-1.5V13z" />
          </svg>
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">เกิดข้อผิดพลาด</h1>
        <p className="mt-2 text-sm text-slate-600">ขออภัย ระบบขัดข้องชั่วคราว ข้อมูลของคุณยังอยู่ครบ กรุณาลองใหม่อีกครั้ง</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => retry()}
            className="min-h-11 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-strong"
          >
            ลองอีกครั้ง
          </button>
          <Link
            href="/"
            className="flex min-h-11 items-center rounded-full px-6 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </main>
  );
}
