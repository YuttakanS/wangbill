"use client";

import { useRef } from "react";

/** Delete with an in-app confirmation dialog. */
export function DeleteButton({ onDelete, name }: { onDelete: () => void; name: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="btn btn-destructive btn-md w-full">
        ลบรายการนี้
      </button>
      <dialog
        ref={ref}
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="sheet confirm bg-white p-0 text-black"
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        {/* Padding lives on this wrapper so clicks on it are not mistaken for backdrop clicks. */}
        <div className="p-6">
          <h2 id="delete-title" className="font-display text-[24px] leading-[1.1] text-black">
            ลบ “{name}” ใช่ไหม?
          </h2>
          <p id="delete-desc" className="mt-3 text-[16px] leading-[1.6] text-black">
            รายการนี้จะหายไปจากหน้าสรุปและไฟล์ปฏิทิน และกู้คืนไม่ได้
          </p>
          <div className="mt-6 flex gap-3 pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              autoFocus
              onClick={() => ref.current?.close()}
              className="btn btn-secondary btn-md flex-1"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => {
                ref.current?.close();
                onDelete();
              }}
              className="btn btn-destructive btn-md flex-1"
            >
              ลบ
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
