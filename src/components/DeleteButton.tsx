"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";

function ConfirmSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 flex-1 rounded-control bg-red-700 px-4 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
    >
      {pending ? "กำลังลบ…" : "ลบ"}
    </button>
  );
}

/** Delete with an in-app confirmation dialog. */
export function DeleteButton({ action, name }: { action: () => Promise<void>; name: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="min-h-11 w-full rounded-control px-4 font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"
      >
        ลบรายการนี้
      </button>
      <dialog
        ref={ref}
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="sheet confirm bg-white p-0 text-slate-900 shadow-[var(--shadow-overlay)]"
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        {/* Padding lives on this wrapper so clicks on it are not mistaken for backdrop clicks. */}
        <div className="p-6">
        <h2 id="delete-title" className="text-lg font-bold">
          ลบ “{name}” ใช่ไหม?
        </h2>
        <p id="delete-desc" className="mt-2 text-sm text-slate-600">
          รายการนี้จะหายไปจากหน้าสรุปและไฟล์ปฏิทิน และกู้คืนไม่ได้
        </p>
        <form action={action} className="mt-6 flex gap-2 pb-[env(safe-area-inset-bottom)]">
          <button
            type="button"
            autoFocus
            onClick={() => ref.current?.close()}
            className="min-h-11 flex-1 rounded-control px-4 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <ConfirmSubmit />
        </form>
        </div>
      </dialog>
    </>
  );
}
