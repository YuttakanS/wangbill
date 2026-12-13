import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Subscription } from "../types";
import type { SubscriptionInput } from "../validation";

// RLS restricts every query to the signed-in user's rows. The explicit
// user_id filters below are defense in depth and let Postgres use the index.

const COLUMNS = "id, name, price_satang, cycle, first_billing_date";

interface Row {
  id: string;
  name: string;
  price_satang: number;
  cycle: "monthly" | "yearly";
  first_billing_date: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (id: string) => UUID_RE.test(id);

function fromRow(r: Row): Subscription {
  return {
    id: r.id,
    name: r.name,
    priceSatang: r.price_satang,
    cycle: r.cycle,
    firstBillingDate: r.first_billing_date,
  };
}

function toRow(input: SubscriptionInput) {
  return {
    name: input.name,
    price_satang: input.priceSatang,
    cycle: input.cycle,
    first_billing_date: input.firstBillingDate,
  };
}

/** All of the user's subscriptions in one query. */
export async function listSubscriptions(db: SupabaseClient, userId: string): Promise<Subscription[]> {
  const { data, error } = await db.from("subscriptions").select(COLUMNS).eq("user_id", userId);
  if (error) throw new Error(`listSubscriptions: ${error.message}`);
  return (data as Row[]).map(fromRow);
}

export async function getSubscription(db: SupabaseClient, userId: string, id: string): Promise<Subscription | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db
    .from("subscriptions")
    .select(COLUMNS)
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`getSubscription: ${error.message}`);
  return data ? fromRow(data as Row) : null;
}

export async function createSubscription(db: SupabaseClient, userId: string, input: SubscriptionInput): Promise<void> {
  const { error } = await db.from("subscriptions").insert({ ...toRow(input), user_id: userId });
  if (error) throw new Error(`createSubscription: ${error.message}`);
}

/** Returns false when no row of this user's matched (deleted, or not theirs). */
export async function updateSubscription(
  db: SupabaseClient,
  userId: string,
  id: string,
  input: SubscriptionInput,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data, error } = await db
    .from("subscriptions")
    .update(toRow(input))
    .eq("user_id", userId)
    .eq("id", id)
    .select("id");
  if (error) throw new Error(`updateSubscription: ${error.message}`);
  return data.length > 0;
}

export async function deleteSubscription(db: SupabaseClient, userId: string, id: string): Promise<void> {
  if (!isUuid(id)) return;
  const { error } = await db.from("subscriptions").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`deleteSubscription: ${error.message}`);
}
