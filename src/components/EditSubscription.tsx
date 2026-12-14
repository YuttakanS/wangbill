"use client";

import { notFound, useRouter } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { deleteSubscription } from "@/lib/storage";
import { useSubscriptions } from "@/lib/use-subscriptions";
import { DeleteButton } from "./DeleteButton";
import { SubscriptionForm } from "./SubscriptionForm";

/** Edit form + delete, shared by the full page and the sheet. */
export function EditSubscription({ params }: { params: Promise<{ id: string }> }) {
  use(browser("Subscriptions are stored in localStorage."));
  const { id } = use(params);
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const subs = useSubscriptions();
  const sub = subs.find((item) => item.id === id) ?? null;

  if (!sub) {
    if (isDeleting) return null;
    notFound();
  }

  return (
    <div className="space-y-6">
      <SubscriptionForm key={sub.id} subscription={sub} />
      <div className="border-t-[3px] border-black pt-6">
        <DeleteButton
          name={sub.name}
          onDelete={() => {
            setIsDeleting(true);
            deleteSubscription(sub.id);
            router.replace("/?deleted=1");
          }}
        />
      </div>
    </div>
  );
}

export function EditSubscriptionSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="กำลังโหลด">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-28 animate-pulse border-[3px] border-border-disabled bg-surface-sunken motion-reduce:animate-none" />
          <div className="h-12 animate-pulse border-[3px] border-border-disabled bg-surface-sunken motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}
