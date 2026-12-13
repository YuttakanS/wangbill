"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createSubscription,
  deleteSubscription,
  updateSubscription,
} from "@/lib/data/subscriptions";
import { requireUser } from "@/lib/supabase/server";
import { parseSubscriptionForm, type FieldErrors } from "@/lib/validation";

export interface FormValues {
  name: string;
  price: string;
  cycle: string;
  firstBillingDate: string;
}

export interface FormState {
  errors?: FieldErrors;
  message?: string;
  /** What the user submitted, so a failed submit does not wipe the form. */
  values?: FormValues;
  /** Increments per failed submit; used as the form key so inputs re-mount with `values`. */
  attempt?: number;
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

function failed(prev: FormState, formData: FormData, rest: Pick<FormState, "errors" | "message">): FormState {
  return { ...rest, values: submitted(formData), attempt: (prev.attempt ?? 0) + 1 };
}

// Every action verifies the user itself; the id argument comes from the client,
// so ownership is enforced by RLS plus the user_id filter in the data layer.

export async function createSubscriptionAction(prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  const parsed = parseSubscriptionForm(formData);
  if (!parsed.ok) return failed(prev, formData, { errors: parsed.errors });
  try {
    await createSubscription(supabase, userId, parsed.data);
  } catch (err) {
    console.error(err);
    return failed(prev, formData, { message: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" });
  }
  revalidatePath("/");
  redirect("/?saved=1");
}

export async function updateSubscriptionAction(
  id: string,
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  const parsed = parseSubscriptionForm(formData);
  if (!parsed.ok) return failed(prev, formData, { errors: parsed.errors });
  let found: boolean;
  try {
    found = await updateSubscription(supabase, userId, id, parsed.data);
  } catch (err) {
    console.error(err);
    return failed(prev, formData, { message: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" });
  }
  if (!found) return failed(prev, formData, { message: "ไม่พบรายการนี้ อาจถูกลบไปแล้ว" });
  revalidatePath("/");
  redirect("/?saved=1");
}

export async function deleteSubscriptionAction(id: string): Promise<void> {
  const { supabase, userId } = await requireUser();
  await deleteSubscription(supabase, userId, id);
  revalidatePath("/");
  redirect("/?deleted=1");
}

export async function signOutAction(): Promise<void> {
  const { supabase } = await requireUser();
  // Sign out on this device only.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
