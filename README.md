# Wangbill

A mobile-first web app (Thai UI) that shows what you pay for subscriptions and when the next charge is.

- Add / edit / delete subscriptions: name, price (THB), monthly or yearly, first billing date
- Dashboard: total per month (yearly plans ÷ 12) and per year
- Charges due in the next 7 days (today through today + 6)
- Export to `.ics` with recurrence and a reminder 1 day before each charge
- Data is stored locally in browser `localStorage` — no account, login, or backend setup required

Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Vitest.

## How billing dates work

- Prices are stored as integer **satang** (`priceSatang`), never floats.
- Only `firstBillingDate` is stored. The n-th charge is computed directly from it
  (`nthBillingDate` in `src/lib/dates.ts`); dates are never chained from a previous result.
- If a month lacks the billing day (29–31, or 29 Feb on a yearly plan), the charge falls on the
  last day of that month, and the next month goes back to the original day (31 Jan → 28 Feb → 31 Mar).
- Dates are calendar dates in **Asia/Bangkok**; "today" is Bangkok's date.
- The `.ics` uses `BYMONTHDAY=28,29,30,31;BYSETPOS=-1` (and `BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1`
  for 29 Feb yearly) so calendars follow the same month-end rule. A plain `BYMONTHDAY=31` would skip
  short months. Tests check the RRULE expansion against the app's own dates with an independent
  RFC 5545 library.
- Calendar compatibility: Apple Calendar supports `BYSETPOS`. Google Calendar import is expected to
  work but should be checked with a real import. Outlook may not support this rule; if a client
  ignores `BYSETPOS`, it would show extra events on days 28–31.

## Local setup

Requires Node.js 22+ (developed on 24).

```bash
npm install
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev`, `npm run build`, `npm test`, `npm run lint`.

## Project layout

```
src/
  app/                 routes (dashboard, subscriptions/new, subscriptions/[id]/edit, @modal)
  components/          Dashboard, SubscriptionForm, EditSubscription, DeleteButton, Sheet, Toast
  lib/
    storage.ts         localStorage persistence + subscription listener
    use-subscriptions.ts  React useSyncExternalStore hook
    dates.ts           calendar-date math, Bangkok "today", month-end clamping
    money.ts           satang parsing / formatting
    summary.ts         one-pass totals, next dates, due-soon list
    ics.ts             iCalendar export (RRULE + VALARM)
    validation.ts      form parsing (Thai error messages)
```
