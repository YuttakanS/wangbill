import type { Metadata } from "next";
import { createSubscriptionAction } from "@/app/actions";
import { BackLink } from "@/components/BackLink";
import { SubscriptionForm } from "@/components/SubscriptionForm";

export const metadata: Metadata = { title: "เพิ่มรายการ · Wangbill" };

// Full page (direct link or refresh). From the dashboard this opens as a sheet instead.
export default function NewSubscriptionPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-4 pb-12 sm:px-6">
      <BackLink />
      <h1 className="mb-6 text-2xl font-bold text-slate-900">เพิ่มรายการสมาชิก</h1>
      <div className="rounded-card bg-white p-6 shadow-card ring-1 ring-slate-200/70">
        <SubscriptionForm action={createSubscriptionAction} submitLabel="บันทึก" />
      </div>
    </main>
  );
}
