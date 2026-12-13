"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions";
import type { Cycle } from "@/lib/types";
import { useSheetClose } from "./Sheet";

interface Props {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  defaults?: {
    name: string;
    price: string;
    cycle: Cycle;
    firstBillingDate: string;
  };
}

const inputClass =
  "block min-h-12 w-full rounded-control border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20 aria-[invalid=true]:border-red-600 aria-[invalid=true]:focus:ring-red-600/20";

const labelClass = "mb-2 block text-sm font-medium text-slate-700";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1 text-sm text-red-700">
      <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor" aria-hidden>
        <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm-.75 4.5h1.5v5h-1.5v-5zm0 6.5h1.5v1.5h-1.5V13z" />
      </svg>
      {message}
    </p>
  );
}

function CancelButton() {
  const closeSheet = useSheetClose();
  const cls =
    "flex min-h-12 flex-1 items-center justify-center rounded-control px-4 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50";
  if (closeSheet) {
    return (
      <button type="button" onClick={closeSheet} className={cls}>
        ยกเลิก
      </button>
    );
  }
  return (
    <Link href="/" className={cls}>
      ยกเลิก
    </Link>
  );
}

export function SubscriptionForm({ action, submitLabel, defaults }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const e = state.errors ?? {};
  // After a failed submit, show what the user typed rather than the original defaults.
  const v = state.values ?? defaults;
  const cycle = v?.cycle === "yearly" ? "yearly" : "monthly";
  const inSheet = useSheetClose() !== null;
  const wrapper = useRef<HTMLDivElement>(null);

  // After a failed submit the form re-mounts; move focus to the first invalid field
  // so keyboard and screen-reader users land on the error.
  useEffect(() => {
    if (!state.attempt) return;
    const target =
      wrapper.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      wrapper.current?.querySelector<HTMLElement>('[role="alert"]');
    target?.focus();
  }, [state.attempt]);

  return (
    <div ref={wrapper}>
    <form key={state.attempt ?? 0} action={formAction} className="space-y-6" noValidate>
      <div>
        <label htmlFor="name" className={labelClass}>
          ชื่อบริการ
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={100}
          autoComplete="off"
          enterKeyHint="next"
          autoFocus={inSheet && !state.attempt}
          placeholder="เช่น Netflix, Spotify"
          defaultValue={v?.name}
          aria-invalid={!!e.name}
          aria-describedby={e.name ? "name-error" : undefined}
          className={inputClass}
        />
        <FieldError id="name-error" message={e.name} />
      </div>

      <div>
        <label htmlFor="price" className={labelClass}>
          ราคาต่อรอบ
        </label>
        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-500">
            ฿
          </span>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="decimal"
            enterKeyHint="next"
            required
            placeholder="0.00"
            defaultValue={v?.price}
            aria-invalid={!!e.price}
            aria-describedby={e.price ? "price-error" : undefined}
            className={`${inputClass} pl-10 tabular-nums`}
          />
        </div>
        <FieldError id="price-error" message={e.price} />
      </div>

      <fieldset aria-describedby={e.cycle ? "cycle-error" : undefined}>
        <legend className={labelClass}>รอบการชำระ</legend>
        <div className="grid grid-cols-2 gap-2 rounded-control bg-slate-100 p-1">
          {(
            [
              ["monthly", "รายเดือน"],
              ["yearly", "รายปี"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-[0.5rem] text-base text-slate-600 transition-colors has-checked:bg-white has-checked:font-semibold has-checked:text-brand-ink has-checked:shadow-card has-focus-visible:ring-2 has-focus-visible:ring-brand"
            >
              <input type="radio" name="cycle" value={value} defaultChecked={cycle === value} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        <FieldError id="cycle-error" message={e.cycle} />
      </fieldset>

      <div>
        <label htmlFor="firstBillingDate" className={labelClass}>
          วันที่เรียกเก็บครั้งแรก
        </label>
        <input
          id="firstBillingDate"
          name="firstBillingDate"
          type="date"
          required
          min="2000-01-01"
          max="2100-12-31"
          defaultValue={v?.firstBillingDate}
          aria-invalid={!!e.firstBillingDate}
          aria-describedby={e.firstBillingDate ? "date-error date-hint" : "date-hint"}
          className={inputClass}
        />
        <FieldError id="date-error" message={e.firstBillingDate} />
        <p id="date-hint" className="mt-2 text-xs text-slate-500">
          ถ้าเดือนไหนไม่มีวันที่นี้ (เช่น 31) จะนับเป็นวันสุดท้ายของเดือนนั้น
        </p>
      </div>

      {state.message && (
        <p role="alert" tabIndex={-1} className="rounded-control bg-red-50 px-4 py-3 text-sm text-red-800 outline-none">
          {state.message}
        </p>
      )}

      <div className="flex gap-2 pt-2">
        <CancelButton />
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 flex-1 rounded-control bg-brand px-4 font-semibold text-white transition-colors hover:bg-brand-strong disabled:opacity-60"
        >
          {pending ? "กำลังบันทึก…" : submitLabel}
        </button>
      </div>
    </form>
    </div>
  );
}
