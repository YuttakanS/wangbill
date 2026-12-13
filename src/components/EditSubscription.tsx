import { notFound } from "next/navigation";
import { deleteSubscriptionAction, updateSubscriptionAction } from "@/app/actions";
import { getSubscription } from "@/lib/data/subscriptions";
import { satangToBahtInput } from "@/lib/money";
import { requireUser } from "@/lib/supabase/server";
import { DeleteButton } from "./DeleteButton";
import { SubscriptionForm } from "./SubscriptionForm";

/** Edit form + delete, shared by the full page and the sheet. */
export async function EditSubscription({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId } = await requireUser();
  const sub = await getSubscription(supabase, userId, id);
  if (!sub) notFound();

  return (
    <div className="space-y-6">
      <SubscriptionForm
        action={updateSubscriptionAction.bind(null, sub.id)}
        submitLabel="บันทึกการแก้ไข"
        defaults={{
          name: sub.name,
          price: satangToBahtInput(sub.priceSatang),
          cycle: sub.cycle,
          firstBillingDate: sub.firstBillingDate,
        }}
      />
      <div className="border-t border-slate-100 pt-6">
        <DeleteButton action={deleteSubscriptionAction.bind(null, sub.id)} name={sub.name} />
      </div>
    </div>
  );
}

export function EditSubscriptionSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="กำลังโหลด">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-12 animate-pulse rounded-control bg-slate-200" />
        </div>
      ))}
    </div>
  );
}
