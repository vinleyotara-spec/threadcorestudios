import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AdminNav />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">{children}</div>
    </>
  );
}
