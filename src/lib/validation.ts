import { parseISODate } from "./dates";
import { parseBahtToSatang } from "./money";
import type { Cycle, ISODate } from "./types";

export interface SubscriptionInput {
  name: string;
  priceSatang: number;
  cycle: Cycle;
  firstBillingDate: ISODate;
}

export type FieldErrors = Partial<Record<"name" | "price" | "cycle" | "firstBillingDate", string>>;

export type ParseResult =
  | { ok: true; data: SubscriptionInput }
  | { ok: false; errors: FieldErrors };

export const NAME_MAX = 100;
/** Accepted range for a first billing date entered by the user. */
export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;

export function parseSubscriptionForm(formData: FormData): ParseResult {
  const str = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };
  const errors: FieldErrors = {};

  const name = str("name").trim();
  if (!name) errors.name = "กรุณากรอกชื่อบริการ";
  else if (name.length > NAME_MAX) errors.name = `ชื่อยาวได้ไม่เกิน ${NAME_MAX} ตัวอักษร`;

  const priceSatang = parseBahtToSatang(str("price"));
  if (priceSatang === null) errors.price = "กรุณากรอกราคาเป็นตัวเลขมากกว่า 0 (ทศนิยมไม่เกิน 2 ตำแหน่ง)";

  const cycleRaw = str("cycle");
  const cycle: Cycle | null = cycleRaw === "monthly" || cycleRaw === "yearly" ? cycleRaw : null;
  if (!cycle) errors.cycle = "กรุณาเลือกรอบการชำระ";

  const firstBillingDate = str("firstBillingDate");
  const date = parseISODate(firstBillingDate);
  if (!date) errors.firstBillingDate = "กรุณาเลือกวันที่ให้ถูกต้อง";
  else if (date.y < MIN_YEAR || date.y > MAX_YEAR)
    errors.firstBillingDate = `กรุณาเลือกปี ค.ศ. ${MIN_YEAR}–${MAX_YEAR}`;

  if (Object.keys(errors).length > 0 || priceSatang === null || !cycle) {
    return { ok: false, errors };
  }
  return { ok: true, data: { name, priceSatang, cycle, firstBillingDate } };
}
