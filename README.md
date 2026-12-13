# Wangbill

A mobile-first web app (Thai UI) that shows what you pay for subscriptions and when the next charge is.

- Add / edit / delete subscriptions: name, price (THB), monthly or yearly, first billing date
- Dashboard: total per month (yearly plans ÷ 12) and per year
- Charges due in the next 7 days (today through today + 6)
- Export to `.ics` with recurrence and a reminder 1 day before each charge

Stack: Next.js 16 (App Router, Server Components, Server Actions), TypeScript, Tailwind CSS v4, Supabase (Auth + Postgres), Vitest.

## How billing dates work

- Prices are stored as integer **satang** (`price_satang`), never floats.
- Only `first_billing_date` is stored. The n-th charge is computed directly from it
  (`nthBillingDate` in `src/lib/dates.ts`); dates are never chained from a previous result.
- If a month lacks the billing day (29–31, or 29 Feb on a yearly plan), the charge falls on the
  last day of that month, and the next month goes back to the original day (31 Jan → 28 Feb → 31 Mar).
- Dates are calendar dates in **Asia/Bangkok**: Postgres `date` columns, and "today" is Bangkok's date.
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
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

`.env.local` (gitignored):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The **publishable** key (`sb_publishable_…`) or legacy anon key |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; your production URL on Vercel |

Never add the service role / secret key. The app only needs the publishable key, and refuses to start
if a secret key is configured. Row Level Security protects the data.

Scripts: `npm run dev`, `npm run build`, `npm test`, `npm run lint`.

## Supabase setup

1. **Schema**: run `supabase/migrations/20261213000000_create_subscriptions.sql` (SQL editor or
   `supabase db push`). It creates `subscriptions`, an index on `user_id`, check constraints, and RLS
   policies so each user can only select / insert / update / delete their own rows. `anon` has no access.
2. **Auth → URL Configuration**
   - Site URL: your production URL (e.g. `https://wangbill.vercel.app`)
   - Redirect URLs: `http://localhost:3000/auth/confirm` and `https://<your-domain>/auth/confirm`
3. **Auth → Email Templates → Magic Link** (recommended for phones): replace the link with
   ```html
    
   ```
   This lets a link opened in a different browser, such as the phone's mail app, still sign in.
   With the default template, the link only works in the same browser that requested it.
4. Optional: set up custom SMTP (Auth → SMTP). The built-in mailer has a low hourly rate limit.

## Deploy to Vercel

1. Push the repo to GitHub, GitLab or Bitbucket.
2. In Vercel: **Add New → Project**, import the repo. The framework is detected as Next.js; keep the
   default build settings.
3. Under **Environment Variables** (Production and Preview), add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = the production URL, e.g. `https://wangbill.vercel.app`. This is
     required in production; magic links are built from it.
     For Preview, either set it to the preview domain (and add that `/auth/confirm` URL to Supabase),
     or accept that magic links requested on a preview sign you in on production.
     `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing them.
4. Deploy, then add the production URL to Supabase Site URL and Redirect URLs (see above).
5. Check it: sign in with a magic link, add a subscription, and download `/export.ics`.

CLI alternative: `npx vercel link`, then `npx vercel env add <NAME>` for each variable, then
`npx vercel --prod`.

## Project layout

```
src/
  app/                 routes (dashboard, login, auth/confirm, subscriptions/new, [id]/edit, export.ics)
  components/          Dashboard (server), SubscriptionForm & DeleteButton (client)
  lib/
    dates.ts           calendar-date math, Bangkok "today", month-end clamping
    money.ts           satang parsing / formatting
    summary.ts         one-pass totals, next dates, due-soon list
    ics.ts             iCalendar export (RRULE + VALARM)
    validation.ts      form parsing (Thai error messages)
    data/              Supabase queries (one query for the list)
    supabase/          server client + env checks
  proxy.ts             session refresh + sign-in redirect
supabase/migrations/   schema + RLS
```
