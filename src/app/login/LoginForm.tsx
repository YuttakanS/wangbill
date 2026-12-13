"use client";

import { useActionState } from "react";
import { sendMagicLinkAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(sendMagicLinkAction, {});

  if (state.status === "sent") {
    return (
      <div role="status" className="text-brand-ink">
        <p className="font-semibold">ส่งลิงก์เข้าสู่ระบบแล้ว</p>
        <p className="mt-1 text-sm">
          เปิดอีเมล <span className="font-medium break-all">{state.email}</span> แล้วกดลิงก์เพื่อเข้าสู่ระบบ
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
          อีเมล
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          defaultValue={state.email}
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "email-error" : undefined}
          className="block min-h-12 w-full rounded-control border border-slate-300 bg-white px-4 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 aria-[invalid=true]:border-red-600"
        />
        {state.status === "error" && (
          <p id="email-error" role="alert" className="mt-2 text-sm text-red-700">
            {state.message}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-control bg-brand px-4 text-base font-semibold text-white transition-colors hover:bg-brand-strong disabled:opacity-60"
      >
        {pending ? "กำลังส่ง…" : "ส่งลิงก์เข้าสู่ระบบ"}
      </button>
      <p className="text-center text-xs text-slate-500">ไม่ต้องใช้รหัสผ่าน เราจะส่งลิงก์ไปที่อีเมลของคุณ</p>
    </form>
  );
}
