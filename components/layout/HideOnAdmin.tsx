"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The public site's header, footer and floating WhatsApp button aren't shown inside the admin area. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
