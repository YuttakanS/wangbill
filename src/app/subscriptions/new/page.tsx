import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";
import { SubscriptionForm } from "@/components/SubscriptionForm";

export const metadata: Metadata = { title: "เพิ่มรายการ · Wangbill" };

// Full page (direct link or refresh). From the dashboard this opens as a sheet instead.
export default function NewSubscriptionPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-6 pb-16 sm:px-6">
      <BackLink />
      <h1 className="mb-6 font-display text-[32px] leading-[1.05] text-black sm:text-[48px]">เพิ่มรายการสมาชิก</h1>
      <div className="card-elevated">
        <SubscriptionForm />
      </div>
    </main>
  );
}
