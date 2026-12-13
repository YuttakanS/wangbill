import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center px-4">
      <div className="w-full rounded-card bg-white p-8 text-center shadow-card ring-1 ring-slate-200/70">
        <p aria-hidden className="text-4xl font-bold text-slate-300 tabular-nums">404</p>
        <h1 className="mt-4 text-lg font-bold text-slate-900">ไม่พบหน้าที่คุณต้องการ</h1>
        <p className="mt-2 text-sm text-slate-600">รายการนี้อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-strong"
        >
          กลับหน้าหลัก
        </Link>
      </div>
    </main>
  );
}
