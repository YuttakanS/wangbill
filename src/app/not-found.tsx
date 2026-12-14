import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg items-center px-4 py-12">
      <div className="card-elevated w-full">
        <p aria-hidden className="font-display text-[64px] leading-none text-black tabular-nums">
          404
        </p>
        <h1 className="mt-4 font-display text-[32px] leading-[1.1] text-black">ไม่พบหน้าที่คุณต้องการ</h1>
        <p className="mt-3 text-[16px] leading-[1.6] text-black">รายการนี้อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
        <Link href="/" className="btn btn-primary btn-md mt-8">
          กลับหน้าหลัก
        </Link>
      </div>
    </main>
  );
}
