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
        <p className="toast border-[3px] border-white bg-black px-6 py-3 font-mono text-[15px] font-bold text-white uppercase outline-[3px] outline-black">
          {message}
        </p>
      )}
    </div>
  );
}
