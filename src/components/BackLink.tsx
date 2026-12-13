import Link from "next/link";

export function BackLink() {
  return (
    <Link
      href="/"
      className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
    >
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 4l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      กลับหน้าหลัก
    </Link>
  );
}
