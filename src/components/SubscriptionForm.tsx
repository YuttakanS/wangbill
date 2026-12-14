"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { satangToBahtInput } from "@/lib/money";
import { createSubscription, updateSubscription } from "@/lib/storage";
import type { Cycle, Subscription } from "@/lib/types";
import { parseSubscriptionForm, type FieldErrors } from "@/lib/validation";
import { useSheetClose } from "./Sheet";

interface FormValues {
  name: string;
  price: string;
  cycle: string;
  firstBillingDate: string;
}

interface FormState {
  errors?: FieldErrors;
  message?: string;
  /** What the user submitted, so a failed submit does not wipe the form. */
  values?: FormValues;
  /** Increments per failed submit or reset; used as the form key so inputs re-mount cleanly. */
  attempt?: number;
}

interface Props {
  subscription?: Subscription;
}

function submitted(formData: FormData): FormValues {
  const str = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    name: str("name"),
    price: str("price"),
    cycle: str("cycle"),
    firstBillingDate: str("firstBillingDate"),
  };
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="error-raw">
      {message}
    </p>
  );
}

function CancelButton() {
  const closeSheet = useSheetClose();
  const cls = "btn btn-secondary btn-md flex-1";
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

export function SubscriptionForm({ subscription }: Props) {
  const router = useRouter();
  const [state, setState] = useState<FormState>({});
  const e = state.errors ?? {};

  const defaults = subscription
    ? {
        name: subscription.name,
        price: satangToBahtInput(subscription.priceSatang),
        cycle: subscription.cycle,
        firstBillingDate: subscription.firstBillingDate,
      }
    : undefined;

  const submitLabel = subscription ? "บันทึกการแก้ไข" : "บันทึก";

  // After a failed submit, show what the user typed rather than the original defaults.
  const v = state.values ?? defaults;
  const cycle: Cycle = v?.cycle === "yearly" ? "yearly" : "monthly";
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = parseSubscriptionForm(formData);
    if (!parsed.ok) {
      setState((prev) => ({
        errors: parsed.errors,
        values: submitted(formData),
        attempt: (prev.attempt ?? 0) + 1,
      }));
      return;
    }

    try {
      if (subscription) {
        const found = updateSubscription(subscription.id, parsed.data);
        if (!found) {
          setState((prev) => ({
            message: "ไม่พบรายการนี้ อาจถูกลบไปแล้ว",
            values: submitted(formData),
            attempt: (prev.attempt ?? 0) + 1,
          }));
          return;
        }
      } else {
        createSubscription(parsed.data);
      }
    } catch (err) {
      console.error(err);
      setState((prev) => ({
        message: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        values: submitted(formData),
        attempt: (prev.attempt ?? 0) + 1,
      }));
      return;
    }

    setState((prev) => ({ attempt: (prev.attempt ?? 0) + 1 }));
    router.replace("/?saved=1");
  }

  return (
    <div ref={wrapper}>
      <form key={state.attempt ?? 0} onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div>
          <label htmlFor="name" className="label-raw">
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
            className="input-raw"
          />
          <FieldError id="name-error" message={e.name} />
        </div>

        <div>
          <label htmlFor="price" className="label-raw">
            ราคาต่อรอบ
          </label>
          <div className="flex items-stretch">
            <span
              aria-hidden
              className="flex items-center border-y-[3px] border-l-[3px] border-black bg-black px-3.5 font-mono text-[15px] font-bold text-white"
            >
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
              className="input-raw tabular-nums"
            />
          </div>
          <FieldError id="price-error" message={e.price} />
        </div>

        <fieldset aria-describedby={e.cycle ? "cycle-error" : undefined}>
          <legend className="label-raw">รอบการชำระ</legend>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["monthly", "รายเดือน"],
                ["yearly", "รายปี"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center gap-3 border-[3px] border-black bg-white px-4 py-2 font-sans text-[16px] font-semibold text-black hover:bg-surface-sunken has-checked:border-[5px] has-checked:px-[14px] has-checked:py-[6px]"
              >
                <input
                  type="radio"
                  name="cycle"
                  value={value}
                  defaultChecked={cycle === value}
                  className="radio-raw"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <FieldError id="cycle-error" message={e.cycle} />
        </fieldset>

        <div>
          <label htmlFor="firstBillingDate" className="label-raw">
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
            className="input-raw"
          />
          <FieldError id="date-error" message={e.firstBillingDate} />
          <p id="date-hint" className="helper-raw">
            ถ้าเดือนไหนไม่มีวันที่นี้ (เช่น 31) จะนับเป็นวันสุดท้ายของเดือนนั้น
          </p>
        </div>

        {state.message && (
          <p
            role="alert"
            tabIndex={-1}
            className="border-[3px] border-error bg-white px-4 py-3 text-[14px] font-semibold text-error outline-none"
          >
            {state.message}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <CancelButton />
          <button type="submit" className="btn btn-primary btn-md flex-1">
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
