-- Wangbill: subscriptions table with Row Level Security.
-- Money is integer satang. Billing dates are plain calendar dates (Asia/Bangkok),
-- stored as `date`, never as timestamps.

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  price_satang integer not null check (price_satang > 0 and price_satang <= 1000000000),
  cycle text not null check (cycle in ('monthly', 'yearly')),
  first_billing_date date not null
    check (first_billing_date between date '2000-01-01' and date '2100-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.subscriptions.price_satang is 'Price per cycle in satang (1 THB = 100 satang).';
comment on column public.subscriptions.first_billing_date is 'First charge date (Asia/Bangkok calendar date). Next dates are computed from this.';

-- The app always filters by owner.
create index subscriptions_user_id_idx on public.subscriptions (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

-- Row Level Security: each user reads and writes only their own rows.
alter table public.subscriptions enable row level security;

revoke all on table public.subscriptions from anon;
grant select, insert, update, delete on table public.subscriptions to authenticated;

create policy "subscriptions_select_own" on public.subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "subscriptions_insert_own" on public.subscriptions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "subscriptions_update_own" on public.subscriptions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "subscriptions_delete_own" on public.subscriptions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
