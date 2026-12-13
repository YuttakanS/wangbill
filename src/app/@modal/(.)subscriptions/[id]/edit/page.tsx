import { Suspense } from "react";
import { EditSubscription, EditSubscriptionSkeleton } from "@/components/EditSubscription";
import { Sheet } from "@/components/Sheet";

// Opened from the dashboard: shows the edit form as a sheet over it.
export default function EditSubscriptionSheet({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Sheet title="แก้ไขรายการ">
      <Suspense fallback={<EditSubscriptionSkeleton />}>
        <EditSubscription params={params} />
      </Suspense>
    </Sheet>
  );
}
