import { Sheet } from "@/components/Sheet";
import { SubscriptionForm } from "@/components/SubscriptionForm";

// Opened from the dashboard: shows the form as a sheet over it.
export default function NewSubscriptionSheet() {
  return (
    <Sheet title="เพิ่มรายการสมาชิก">
      <SubscriptionForm />
    </Sheet>
  );
}
