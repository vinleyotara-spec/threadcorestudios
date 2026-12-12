import { Suspense } from "react";
import { SendCampaign } from "@/components/admin/SendCampaign";

export default function AdminSendPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <SendCampaign />
    </Suspense>
  );
}
