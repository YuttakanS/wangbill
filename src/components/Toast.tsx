"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const MESSAGES = {
  saved: "บันทึกเรียบร้อยแล้ว",
  deleted: "ลบรายการแล้ว",
} as const;

/** Shows a confirmation after a save/delete redirect (?saved=1 / ?deleted=1), then cleans the URL. */
export function Toast() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = params.has("saved") ? "saved" : params.has("deleted") ? "deleted" : null;
  const [message, setMessage] = useState<string | null>(null);
  const [seenKey, setSeenKey] = useState<typeof key>(null);

  // Show the message when the param appears (state adjusted during render, not in an effect).
  if (key !== seenKey) {
    setSeenKey(key);
    if (key) setMessage(MESSAGES[key]);
  }

  // Drop the param so a refresh or Back does not show the toast again.
  useEffect(() => {
    if (key) router.replace(pathname, { scroll: false });
  }, [key, pathname, router]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(t);
  }, [message]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 lg:bottom-8"
    >
      {message && (
        <p className="toast flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white shadow-[var(--shadow-overlay)]">
          <svg viewBox="0 0 20 20" className="size-5 text-emerald-300" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {message}
        </p>
      )}
    </div>
  );
}
