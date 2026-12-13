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
  }, []);

  const close = () => router.back();

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      className="sheet bg-white p-0 text-slate-900 shadow-[var(--shadow-overlay)]"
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
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-6 pt-2 pb-2 sm:pt-4">
          <div aria-hidden className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-300 sm:hidden" />
          <h2 id="sheet-title" className="pt-2 text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="ปิด"
            className="-mr-2 flex size-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetContext.Provider value={close}>{children}</SheetContext.Provider>
        </div>
      </div>
    </dialog>
  );
}
