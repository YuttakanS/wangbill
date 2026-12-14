"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

/** Lets content inside a sheet (e.g. a Cancel button) close it. Null outside a sheet. */
const SheetContext = createContext<(() => void) | null>(null);
export const useSheetClose = () => useContext(SheetContext);

/**
 * Route-driven modal: bottom sheet on mobile, centred dialog from 640px.
 * Uses native <dialog> for focus trapping, Esc and top-layer stacking.
 * Closing goes back in history, which unmounts the intercepted route.
 */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const close = () => router.back();

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      className="sheet bg-white p-0 text-black"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A click on the dialog element itself (not its content) is a backdrop click.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b-[3px] border-black px-6 py-4">
          <h2 id="sheet-title" className="font-display text-[24px] leading-[1.1] text-black sm:text-[32px]">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="ปิด"
            className="btn btn-secondary btn-sm min-h-[44px] min-w-[44px] px-3"
          >
            ปิด
          </button>
        </div>
        <div className="overflow-y-auto px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetContext.Provider value={close}>{children}</SheetContext.Provider>
        </div>
      </div>
    </dialog>
  );
}
