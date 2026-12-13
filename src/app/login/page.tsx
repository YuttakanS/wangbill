import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "เข้าสู่ระบบ · Wangbill" };

async function LinkError({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  if (error !== "link") return null;
  return (
    <p role="alert" className="mb-4 rounded-control bg-red-50 px-4 py-3 text-sm text-red-800">
      ลิงก์เข้าสู่ระบบไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-12">
      <div aria-hidden className="mb-6 flex size-14 items-center justify-center rounded-card bg-brand text-2xl font-bold text-white shadow-card">
        ว
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-brand-ink">Wangbill</h1>
      <p className="mt-2 mb-8 text-slate-600">รู้ทันทีว่าจะโดนตัดค่าสมาชิกอะไร เมื่อไร เท่าไร</p>
      <Suspense fallback={null}>
        <LinkError searchParams={searchParams} />
      </Suspense>
      <div className="rounded-card bg-white p-6 shadow-card ring-1 ring-slate-200/70">
        <LoginForm />
      </div>
    </main>
  );
}
