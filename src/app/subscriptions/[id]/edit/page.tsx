import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { EditSubscription, EditSubscriptionSkeleton } from "@/components/EditSubscription";

export const metadata: Metadata = { title: "แก้ไขรายการ · Wangbill" };

// Full page (direct link or refresh). From the dashboard this opens as a sheet instead.
export default function EditSubscriptionPage({ params }: PageProps<"/subscriptions/[id]/edit">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-6 pb-16 sm:px-6">
      <BackLink />
      <h1 className="mb-6 font-display text-[32px] leading-[1.05] text-black sm:text-[48px]">แก้ไขรายการ</h1>
      <div className="card-elevated">
        <Suspense fallback={<EditSubscriptionSkeleton />}>
          <EditSubscription params={params} />
        </Suspense>
      </div>
    </main>
  );
}
