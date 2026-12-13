import { Suspense } from "react";
import { Dashboard, DashboardSkeleton } from "@/components/Dashboard";
import { Toast } from "@/components/Toast";

export default function Home() {
  return (
    <main>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
      <Suspense fallback={null}>
        <Toast />
      </Suspense>
    </main>
  );
}
