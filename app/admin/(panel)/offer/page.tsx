import { Suspense } from "react";
import { ManualSender } from "@/components/admin/ManualSender";

export default function AdminOfferPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <ManualSender />
    </Suspense>
  );
}
