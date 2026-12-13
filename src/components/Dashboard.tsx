import Link from "next/link";
import type { ReactNode } from "react";
import { listSubscriptions } from "@/lib/data/subscriptions";
import { formatThaiDate, todayInBangkok } from "@/lib/dates";
import { formatSatang } from "@/lib/money";
import { DUE_SOON_DAYS, summarize } from "@/lib/summary";
import { requireUser } from "@/lib/supabase/server";
import type { SubscriptionWithNext } from "@/lib/types";
import { AccountMenu } from "./AccountMenu";
import { ServiceAvatar } from "./ServiceAvatar";

const CYCLE_LABEL = { monthly: "รายเดือน", yearly: "รายปี" } as const;

export const CONTAINER = "mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-8";
const CARD = "rounded-card bg-white shadow-card ring-1 ring-slate-200/70";

function dueLabel(days: number): string {
  if (days === 0) return "วันนี้";
  if (days === 1) return "พรุ่งนี้";
  return `อีก ${days} วัน`;
}

const isSoon = (item: SubscriptionWithNext) => item.daysUntil < DUE_SOON_DAYS;

/** Orange is reserved for "due soon" and always carries text. */
function SoonBadge({ days }: { days: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-soon-soft px-2 py-0.5 text-xs font-semibold text-soon ring-1 ring-soon-line">
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      ใกล้ครบกำหนด · {dueLabel(days)}
    </span>
  );
}

function PlusIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden>
      <path d="M10 4v12M4 10h12" strokeLinecap="round" />
    </svg>
  );
}

export function DashboardHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-4 py-4 lg:py-6">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-brand-ink">Wangbill</h1>
        <p className="text-sm text-slate-500">ค่าสมาชิกของคุณ</p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </header>
  );
}

function AddButtonDesktop() {
  return (
    <Link
      href="/subscriptions/new"
      className="hidden min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-card transition-colors hover:bg-brand-strong lg:inline-flex"
    >
      <PlusIcon />
      เพิ่มรายการ
    </Link>
  );
}

function AddFab() {
  return (
    <Link
      href="/subscriptions/new"
      aria-label="เพิ่มรายการ"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-2 rounded-full bg-brand pr-6 pl-4 font-semibold text-white shadow-[var(--shadow-overlay)] transition-transform active:scale-95 lg:hidden"
    >
      <PlusIcon className="size-6" />
      เพิ่ม
    </Link>
  );
}

function NextChargeCard({ item }: { item: SubscriptionWithNext }) {
  const soon = isSoon(item);
  return (
    <section aria-labelledby="next-heading" className={`${CARD} relative p-6 transition-colors hover:bg-slate-50/60`}>
      <h2 id="next-heading" className="flex items-center justify-between text-sm font-medium text-slate-500">
        จะตัดเงินถัดไป
        {/* The whole card is clickable via this link's stretched hit area. */}
        <Link
          href={`/subscriptions/${item.id}/edit`}
          className="text-sm font-medium text-brand after:absolute after:inset-0 after:rounded-card after:content-['']"
        >
          แก้ไข<span className="sr-only"> {item.name}</span>
        </Link>
      </h2>
      <div className="mt-4 flex items-center gap-4">
        <ServiceAvatar name={item.name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-slate-900">{item.name}</p>
          <p className="text-sm text-slate-500">{formatThaiDate(item.nextBillingDate)}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
        <p className="text-3xl font-bold tabular-nums text-slate-900">{formatSatang(item.priceSatang)}</p>
        {soon ? (
          <SoonBadge days={item.daysUntil} />
        ) : (
          <span className="text-sm font-medium text-slate-600">{dueLabel(item.daysUntil)}</span>
        )}
      </div>
    </section>
  );
}

function TotalsCard({ monthly, yearly, count }: { monthly: number; yearly: number; count: number }) {
  return (
    <section aria-labelledby="totals-heading" className={`${CARD} p-6`}>
      <h2 id="totals-heading" className="text-sm font-medium text-slate-500">
        ค่าใช้จ่ายต่อเดือน
      </h2>
      <p className="mt-2 text-4xl font-bold tracking-tight tabular-nums text-brand-ink">{formatSatang(monthly)}</p>
      <dl className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
        <div>
          <dt className="text-slate-500">ต่อปี</dt>
          <dd className="font-semibold tabular-nums text-slate-900">{formatSatang(yearly)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-slate-500">ทั้งหมด</dt>
          <dd className="font-semibold tabular-nums text-slate-900">{count} รายการ</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-slate-500">ยอดต่อเดือนรวมแพ็กเกจรายปีหาร 12 แล้ว</p>
    </section>
  );
}

function ExportButton() {
  return (
    <div>
      {/* Plain <a>: a file download, not a client-side navigation. */}
      <a
        href="/export.ics"
        download="wangbill.ics"
        className="flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold text-brand ring-1 ring-slate-300 transition-colors hover:bg-white"
      >
        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
          <rect x="3" y="4" width="14" height="13" rx="2" />
          <path d="M3 8h14M7 2.5v3M13 2.5v3" strokeLinecap="round" />
        </svg>
        เพิ่มลงปฏิทิน (.ics)
      </a>
      <p className="mt-2 text-center text-xs text-slate-500">ใช้กับ Google Calendar / ปฏิทิน iPhone แจ้งเตือนก่อน 1 วัน</p>
    </div>
  );
}

function ChargeRow({ item }: { item: SubscriptionWithNext }) {
  return (
    <li>
      <Link
        href={`/subscriptions/${item.id}/edit`}
        aria-label={`แก้ไข ${item.name}`}
        className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100 sm:px-6"
      >
        <ServiceAvatar name={item.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{item.name}</p>
          <p className="text-sm text-slate-500">
            {formatThaiDate(item.nextBillingDate)}
            {!isSoon(item) && <span> · {dueLabel(item.daysUntil)}</span>}
          </p>
          {isSoon(item) && (
            <div className="mt-1">
              <SoonBadge days={item.daysUntil} />
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold tabular-nums text-slate-900">{formatSatang(item.priceSatang)}</p>
          <p className="text-xs text-slate-500">{CYCLE_LABEL[item.cycle]}</p>
        </div>
      </Link>
    </li>
  );
}

function ChargeGroup({ id, title, items }: { id: string; title: string; items: SubscriptionWithNext[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-2 px-1 text-sm font-semibold text-slate-600">
        {title} <span className="font-normal text-slate-500">({items.length})</span>
      </h3>
      <ul className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
        {items.map((item) => (
          <ChargeRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function EmptyState() {
  return (
    <section className={`${CARD} mx-auto mt-4 max-w-md px-6 py-12 text-center`}>
      <div aria-hidden className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
        <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 10h18M7 15h4" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="mt-6 text-lg font-bold text-slate-900">ยังไม่มีรายการสมาชิก</h2>
      <p className="mt-2 text-sm text-slate-600">
        เพิ่ม Netflix, Spotify หรือบริการอื่น ๆ แล้วเราจะบอกว่าจะโดนตัดอะไร เมื่อไร เท่าไร
      </p>
      <Link
        href="/subscriptions/new"
        className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-white shadow-card transition-colors hover:bg-brand-strong"
      >
        <PlusIcon />
        เพิ่มรายการแรก
      </Link>
    </section>
  );
}

export async function Dashboard() {
  const { supabase, userId, email } = await requireUser();
  const subs = await listSubscriptions(supabase, userId);
  const summary = summarize(subs, todayInBangkok());

  const [next, ...rest] = summary.items;
  const soon = rest.filter(isSoon);
  const later = rest.filter((i) => !isSoon(i));

  return (
    <div className={`${CONTAINER} pb-28 lg:pb-12`}>
      <DashboardHeader>
        <AddButtonDesktop />
        <AccountMenu email={email} />
      </DashboardHeader>

      {!next ? (
        <EmptyState />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8">
          <aside className="space-y-4 lg:sticky lg:top-6">
            <NextChargeCard item={next} />
            <TotalsCard
              monthly={summary.monthlyTotalSatang}
              yearly={summary.yearlyTotalSatang}
              count={summary.items.length}
            />
            <div className="hidden lg:block">
              <ExportButton />
            </div>
          </aside>

          <section aria-labelledby="list-heading" className="space-y-6">
            <h2 id="list-heading" className="sr-only">
              รายการถัดจากนี้
            </h2>
            {rest.length === 0 ? (
              <p className={`${CARD} px-6 py-8 text-center text-sm text-slate-500`}>
                มีรายการเดียว แสดงอยู่ในการ์ด “จะตัดเงินถัดไป”
              </p>
            ) : (
              <>
                <ChargeGroup id="soon-heading" title="ภายใน 7 วัน" items={soon} />
                <ChargeGroup id="later-heading" title={soon.length ? "หลังจากนั้น" : "รายการถัดไป"} items={later} />
              </>
            )}
            <div className="lg:hidden">
              <ExportButton />
            </div>
          </section>
        </div>
      )}

      {/* The empty state already has its own primary "add" button. */}
      {next && <AddFab />}
    </div>
  );
}

function Bone({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-card bg-slate-200/80 motion-reduce:animate-none ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className={CONTAINER} role="status" aria-busy="true" aria-label="กำลังโหลด">
      <DashboardHeader>
        <Bone className="size-11 rounded-full!" />
      </DashboardHeader>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        <div className="space-y-4">
          <Bone className="h-48" />
          <Bone className="h-44" />
        </div>
        <div className="space-y-2">
          <Bone className="h-5 w-24" />
          <Bone className="h-64" />
        </div>
      </div>
    </div>
  );
}
