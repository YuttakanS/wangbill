/** A calendar date as `YYYY-MM-DD`, interpreted in Asia/Bangkok. Never a timestamp. */
export type ISODate = string;

export type Cycle = "monthly" | "yearly";

export interface Subscription {
  id: string;
  name: string;
  /** Price per cycle in integer satang (1 THB = 100 satang). */
  priceSatang: number;
  cycle: Cycle;
  firstBillingDate: ISODate;
}

export interface SubscriptionWithNext extends Subscription {
  nextBillingDate: ISODate;
  /** Whole days from today (Bangkok) to nextBillingDate; 0 = today. */
  daysUntil: number;
}

export interface Summary {
  items: SubscriptionWithNext[];
  /** Monthly plans + yearly plans / 12, rounded once at the end. */
  monthlyTotalSatang: number;
  /** Yearly plans + monthly plans * 12. */
  yearlyTotalSatang: number;
  /** Items whose next charge is within the next 7 days, soonest first. */
  dueSoon: SubscriptionWithNext[];
}
