"use client";

import Link from "next/link";
import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { formatThaiDate, todayInBangkok } from "@/lib/dates";
import { buildCalendar } from "@/lib/ics";
import { formatSatang } from "@/lib/money";
import { DUE_SOON_DAYS, summarize } from "@/lib/summary";
import type { Subscription, SubscriptionWithNext } from "@/lib/types";
import { useSubscriptions } from "@/lib/use-subscriptions";

const CYCLE_LABEL = { monthly: "รายเดือน", yearly: "รายปี" } as const;

export const CONTAINER = "mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-8";

function dueLabel(days: number): string {
  if (days === 0) return "วันนี้";
  if (days === 1) return "พรุ่งนี้";
  return `อีก ${days} วัน`;
}

const isSoon = (item: SubscriptionWithNext) => item.daysUntil < DUE_SOON_DAYS;

/** Orange warning status chip reserved for "due soon" and always paired with text. */
function SoonBadge({ days }: { days: number }) {
  return <span className="chip-status chip-status-warning">ใกล้ครบกำหนด · {dueLabel(days)}</span>;
}

export function DashboardHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-4 border-b-[5px] border-black pt-6 pb-5 lg:pt-10 lg:pb-6">
      <div className="min-w-0">
        <h1 className="font-display text-[44px] leading-none tracking-tight text-black uppercase sm:text-[64px]">
          Wangbill
        </h1>
        <p className="mt-2 font-mono text-[14px] tracking-[1px] text-black uppercase">ค่าสมาชิกของคุณ</p>
      </div>
      <div className="flex items-center gap-3">{children}</div>
    </header>
  );
}

function AddButtonDesktop() {
  return (
    <Link href="/subscriptions/new" className="btn btn-primary btn-md hidden lg:inline-flex">
      + เพิ่มรายการ
    </Link>
  );
}

function AddFab() {
  return (
    <Link
      href="/subscriptions/new"
      aria-label="เพิ่มรายการ"
      className="btn btn-primary btn-lg fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 lg:hidden"
    >
      + เพิ่ม
    </Link>
  );
}

function NextChargeCard({ item }: { item: SubscriptionWithNext }) {
  const soon = isSoon(item);
  return (
    <section aria-labelledby="next-heading" className="card-elevated relative">
      <h2 id="next-heading" className="flex items-baseline justify-between gap-4 border-b-[3px] border-black pb-3">
        <span className="font-display text-[14px] text-black uppercase">จะตัดเงินถัดไป</span>
        {/* The whole card is clickable via this link's stretched hit area. */}
        <Link
          href={`/subscriptions/${item.id}/edit`}
          className="font-sans text-[14px] font-bold tracking-[1px] text-link uppercase underline underline-offset-4 after:absolute after:inset-0 after:content-['']"
        >
          แก้ไข<span className="sr-only"> {item.name}</span>
        </Link>
      </h2>
      <div className="mt-5">
        <p className="font-display text-[32px] leading-[1.1] break-words text-black">{item.name}</p>
        <p className="mt-2 font-mono text-[15px] text-black">{formatThaiDate(item.nextBillingDate)}</p>
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <p className="font-display text-[40px] leading-[1.05] text-black tabular-nums sm:text-[48px]">
          {formatSatang(item.priceSatang)}
        </p>
        {soon ? (
          <SoonBadge days={item.daysUntil} />
        ) : (
          <span className="chip-status chip-status-default">{dueLabel(item.daysUntil)}</span>
        )}
      </div>
    </section>
  );
}

function TotalsCard({ monthly, yearly, count }: { monthly: number; yearly: number; count: number }) {
  return (
    <section aria-labelledby="totals-heading" className="card-raw">
      <h2 id="totals-heading" className="font-display text-[14px] text-black uppercase">
        ค่าใช้จ่ายต่อเดือน
      </h2>
      <p className="mt-3 font-display text-[40px] leading-[1.05] text-black tabular-nums sm:text-[48px]">
        {formatSatang(monthly)}
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-4 border-t-[3px] border-black pt-4">
        <div>
          <dt className="text-[12px] font-semibold tracking-[1px] text-content-secondary uppercase">ต่อปี</dt>
          <dd className="mt-1 font-mono text-[15px] font-bold text-black tabular-nums">{formatSatang(yearly)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-[12px] font-semibold tracking-[1px] text-content-secondary uppercase">ทั้งหมด</dt>
          <dd className="mt-1 font-mono text-[15px] font-bold text-black tabular-nums">{count} รายการ</dd>
        </div>
      </dl>
      <p className="helper-raw mt-4">ยอดต่อเดือนรวมแพ็กเกจรายปีหาร 12 แล้ว</p>
    </section>
  );
}

function ExportButton({ subs }: { subs: Subscription[] }) {
  function handleExport() {
    const ics = buildCalendar(subs);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wangbill.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div>
      <button type="button" onClick={handleExport} className="btn btn-secondary btn-md w-full">
        เพิ่มลงปฏิทิน (.ics)
      </button>
      <p className="helper-raw mt-2">ใช้กับ Google Calendar / ปฏิทิน iPhone แจ้งเตือนก่อน 1 วัน</p>
    </div>
  );
}

function ChargeRow({ item }: { item: SubscriptionWithNext }) {
  return (
    <li>
      <Link
        href={`/subscriptions/${item.id}/edit`}
        aria-label={`แก้ไข ${item.name}`}
        className="group flex items-start justify-between gap-4 px-0 py-3 font-sans text-[16px] leading-[1.5] text-black hover:underline active:bg-black active:text-white"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{item.name}</p>
          <p className="font-mono text-[14px]">
            {formatThaiDate(item.nextBillingDate)}
            {!isSoon(item) && <span> · {dueLabel(item.daysUntil)}</span>}
          </p>
          {isSoon(item) && (
            <div className="mt-1.5">
              <SoonBadge days={item.daysUntil} />
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-[15px] font-bold tabular-nums">{formatSatang(item.priceSatang)}</p>
          <p className="text-[12px] tracking-[1px] uppercase">{CYCLE_LABEL[item.cycle]}</p>
        </div>
      </Link>
    </li>
  );
}

function ChargeGroup({ id, title, items }: { id: string; title: string; items: SubscriptionWithNext[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h3
        id={id}
        className="flex items-baseline justify-between font-display text-[28px] leading-[1.1] text-black uppercase sm:text-[32px]"
      >
        <span>{title}</span>
        <span className="font-mono text-[15px] font-normal">[{items.length}]</span>
      </h3>
      <ul className="mt-3 divide-y-[3px] divide-black border-y-[3px] border-black bg-transparent">
        {items.map((item) => (
          <ChargeRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function EmptyState() {
  return (
    <section className="card-elevated mt-10 max-w-xl">
      <h2 className="font-display text-[32px] leading-[1.05] text-black sm:text-[48px]">ยังไม่มีรายการสมาชิก</h2>
      <p className="mt-4 text-[16px] leading-[1.6] text-black">
        เพิ่ม Netflix, Spotify หรือบริการอื่น ๆ แล้วเราจะบอกว่าจะโดนตัดอะไร เมื่อไร เท่าไร
      </p>
      <Link href="/subscriptions/new" className="btn btn-primary btn-lg mt-8">
        + เพิ่มรายการแรก
      </Link>
    </section>
  );
}

export function Dashboard() {
  use(browser("Subscriptions are stored in localStorage."));
  const subs = useSubscriptions();
  const summary = summarize(subs, todayInBangkok());

  const [next, ...rest] = summary.items;
  const soon = rest.filter(isSoon);
  const later = rest.filter((i) => !isSoon(i));

  return (
    <div className={`${CONTAINER} pb-28 lg:pb-16`}>
      <DashboardHeader>
        <AddButtonDesktop />
      </DashboardHeader>

      {!next ? (
        <EmptyState />
      ) : (
        <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
          <aside className="space-y-6 lg:sticky lg:top-6">
            <NextChargeCard item={next} />
            <TotalsCard
              monthly={summary.monthlyTotalSatang}
              yearly={summary.yearlyTotalSatang}
              count={summary.items.length}
            />
            <div className="hidden lg:block">
              <ExportButton subs={subs} />
            </div>
          </aside>

          <section aria-labelledby="list-heading" className="space-y-10">
            <h2 id="list-heading" className="sr-only">
              รายการถัดจากนี้
            </h2>
            {rest.length === 0 ? (
              <p className="card-raw font-mono text-[15px] text-black">
                มีรายการเดียว แสดงอยู่ในการ์ด “จะตัดเงินถัดไป”
              </p>
            ) : (
              <>
                <ChargeGroup id="soon-heading" title="ภายใน 7 วัน" items={soon} />
                <ChargeGroup id="later-heading" title={soon.length ? "หลังจากนั้น" : "รายการถัดไป"} items={later} />
              </>
            )}
            <div className="lg:hidden">
              <ExportButton subs={subs} />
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
  return (
    <div
      className={`animate-pulse border-[3px] border-border-disabled bg-surface-sunken motion-reduce:animate-none ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className={CONTAINER} role="status" aria-busy="true" aria-label="กำลังโหลด">
      <DashboardHeader>
        <Bone className="hidden h-11 w-40 lg:block" />
      </DashboardHeader>
      <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="space-y-6">
          <Bone className="h-56" />
          <Bone className="h-48" />
        </div>
        <div className="space-y-3">
          <Bone className="h-8 w-40" />
          <Bone className="h-64" />
        </div>
      </div>
    </div>
  );
}
