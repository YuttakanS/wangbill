# Wangbill

A mobile-first web app (Thai UI) that shows what you pay for subscriptions and when the next charge is.

- Add / edit / delete subscriptions: name, price (THB), monthly or yearly, first billing date
- Dashboard: total per month (yearly plans ÷ 12) and per year
- Charges due in the next 7 days (today through today + 6)
- Direct **Google Calendar API** sync (creates and updates a dedicated `"Wangbill"` calendar with add/edit/delete reconciliation and a reminder at 09:00 one day before each charge)
- Offline export to `.ics` with recurrence and a reminder 1 day before each charge
- Data is stored locally in browser `localStorage` — no account, login, or database required

Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Vitest.

## How billing dates work

- Prices are stored as integer **satang** (`priceSatang`), never floats.
- Only `firstBillingDate` is stored. The n-th charge is computed directly from it
  (`nthBillingDate` in `src/lib/dates.ts`); dates are never chained from a previous result.
- If a month lacks the billing day (29–31, or 29 Feb on a yearly plan), the charge falls on the
  last day of that month, and the next month goes back to the original day (31 Jan → 28 Feb → 31 Mar).
- Dates are calendar dates in **Asia/Bangkok**; "today" is Bangkok's date.
- The `.ics` and Google Calendar API both use `BYMONTHDAY=28,29,30,31;BYSETPOS=-1` (and
  `BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1` for 29 Feb yearly) so calendars follow the same month-end
  rule. A plain `BYMONTHDAY=31` would skip short months. Tests check the RRULE expansion against the
  app's own dates with an independent RFC 5545 library.

## Local setup

Requires Node.js 22+ (developed on 24).

```bash
npm install
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev`, `npm run build`, `npm test`, `npm run lint`.

## Google Calendar Sync setup (optional)

Wangbill syncs directly from the browser using Google Identity Services (OAuth 2.0 Token Model) and the least-privilege scope `https://www.googleapis.com/auth/calendar.app.created` (access only to the `"Wangbill"` secondary calendar it creates).

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Google Calendar API**.
2. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** and choose **Web application**.
3. Under **Authorized JavaScript origins**, add `http://localhost:3000` (and your production URL, e.g. `https://wangbill.vercel.app`). If your OAuth consent screen is in *Testing* mode, add your Google email under **Test users**.
4. Copy the **Client ID** (`...apps.googleusercontent.com`) and either:
   - Paste it directly into the app's **ตั้งค่า Google Calendar** dialog (stored in `localStorage`), or
   - Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env.local` (or Vercel Environment Variables) for zero-setup sync.

## Project layout

```
src/
  app/                 routes (dashboard, subscriptions/new, subscriptions/[id]/edit, @modal)
  components/          Dashboard, GoogleCalendarSync, SubscriptionForm, EditSubscription, DeleteButton, Sheet, Toast
  lib/
    storage.ts         localStorage persistence + subscription listener
    use-subscriptions.ts  React useSyncExternalStore hook
    google-calendar.ts Google Identity Services OAuth + Calendar API v3 sync engine
    dates.ts           calendar-date math, Bangkok "today", month-end clamping
    money.ts           satang parsing / formatting
    summary.ts         one-pass totals, next dates, due-soon list
    ics.ts             iCalendar export (RRULE + VALARM)
    validation.ts      form parsing (Thai error messages)
```
