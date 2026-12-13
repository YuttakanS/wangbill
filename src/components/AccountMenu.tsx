"use client";

import { useEffect, useRef } from "react";
import { signOutAction } from "@/app/actions";

/** Account menu (top right): email + sign out. <details> works without JS; JS adds outside-click/Esc close. */
export function AccountMenu({ email }: { email: string | null }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const initial = (email?.trim()[0] ?? "?").toUpperCase();

  return (
    <details ref={ref} className="relative">
      <summary
        aria-label="เมนูบัญชี"
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full bg-white text-base font-bold text-brand shadow-card ring-1 ring-slate-200 hover:bg-slate-50 [&::-webkit-details-marker]:hidden"
      >
        {initial}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 rounded-card bg-white p-2 shadow-[var(--shadow-overlay)] ring-1 ring-slate-200">
        <p className="px-4 pt-2 text-xs text-slate-500">เข้าสู่ระบบด้วย</p>
        <p className="truncate px-4 pb-2 text-sm font-medium text-slate-900">{email ?? "-"}</p>
        <form action={signOutAction} className="border-t border-slate-100 pt-2">
          <button
            type="submit"
            className="flex min-h-11 w-full items-center rounded-control px-4 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            ออกจากระบบ
          </button>
        </form>
      </div>
    </details>
  );
}
