"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg items-center px-4 py-12">
      <div role="alert" className="card-elevated w-full">
        <span className="chip-status chip-status-error">ERROR</span>
        <h1 className="mt-4 font-display text-[32px] leading-[1.1] text-black">เกิดข้อผิดพลาด</h1>
        <p className="mt-3 text-[16px] leading-[1.6] text-black">
          ขออภัย ระบบขัดข้องชั่วคราว ข้อมูลของคุณยังอยู่ครบ กรุณาลองใหม่อีกครั้ง
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => retry()} className="btn btn-primary btn-md">
            ลองอีกครั้ง
          </button>
          <Link href="/" className="btn btn-secondary btn-md">
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </main>
  );
}
