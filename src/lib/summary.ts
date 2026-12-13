import { daysBetween, nextBillingDate } from "./dates";
import type { ISODate, Subscription, SubscriptionWithNext, Summary } from "./types";

/**
 * Size of the "due soon" window in calendar days, counting today:
 * daysUntil 0..6 is included, 7 is not (today + 6 is the last day shown).
 */
export const DUE_SOON_DAYS = 7;

/** Computes next dates, totals and the due-soon list in a single pass. */
export function summarize(subs: Subscription[], today: ISODate): Summary {
  let monthlySum = 0;
  let yearlySum = 0;
  const items: SubscriptionWithNext[] = [];
  const dueSoon: SubscriptionWithNext[] = [];

  for (const sub of subs) {
    const next = nextBillingDate(sub.firstBillingDate, sub.cycle, today);
    const item: SubscriptionWithNext = {
      ...sub,
      nextBillingDate: next,
      daysUntil: daysBetween(today, next),
    };
    items.push(item);
    if (sub.cycle === "monthly") monthlySum += sub.priceSatang;
    else yearlySum += sub.priceSatang;
    if (item.daysUntil < DUE_SOON_DAYS) dueSoon.push(item);
  }

  const byNext = (a: SubscriptionWithNext, b: SubscriptionWithNext) =>
    a.nextBillingDate < b.nextBillingDate ? -1 : a.nextBillingDate > b.nextBillingDate ? 1 : a.name.localeCompare(b.name, "th");
  items.sort(byNext);
  dueSoon.sort(byNext);

  return {
    items,
    monthlyTotalSatang: monthlySum + Math.round(yearlySum / 12),
    yearlyTotalSatang: yearlySum + monthlySum * 12,
    dueSoon,
  };
}
