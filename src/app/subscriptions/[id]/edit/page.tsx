import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { EditSubscription, EditSubscriptionSkeleton } from "@/components/EditSubscription";

export const metadata: Metadata = { title: "แก้ไขรายการ · Wangbill" };

// Full page (direct link or refresh). From the dashboard this opens as a sheet instead.
export default function EditSubscriptionPage({ params }: PageProps<"/subscriptions/[id]/edit">) {
  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-4 pb-12 sm:px-6">
      <BackLink />
      <h1 className="mb-6 text-2xl font-bold text-slate-900">แก้ไขรายการ</h1>
      <div className="rounded-card bg-white p-6 shadow-card ring-1 ring-slate-200/70">
        <Suspense fallback={<EditSubscriptionSkeleton />}>
          <EditSubscription params={params} />
        </Suspense>
      </div>
    </main>
  );
}
