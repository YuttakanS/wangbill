import Link from "next/link";

export function BackLink() {
  return (
    <Link
      href="/"
      className="btn-ghost mb-6 inline-flex min-h-[44px] items-center font-sans text-[14px] font-bold tracking-[2px] uppercase"
    >
      ← กลับหน้าหลัก
    </Link>
  );
}
