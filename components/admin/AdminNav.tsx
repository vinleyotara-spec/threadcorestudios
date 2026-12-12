"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminFetch } from "@/components/admin/api";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/send", label: "Send a message" },
  { href: "/admin/history", label: "History" },
];

export function AdminNav() {
  const pathname = usePathname();

  async function signOut() {
    await adminFetch("/api/admin/logout", { json: {} });
    window.location.href = "/admin/login";
  }

  return (
    <header className="border-b border-line bg-surface">
      <nav aria-label="Admin" className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-1 gap-y-2 px-4 py-3 sm:px-6">
        <span className="mr-3 text-sm font-semibold text-ink">Threadcore admin</span>
        {links.map((link) => {
          const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                active ? "bg-ink text-white" : "text-body hover:bg-sunken",
              )}
            >
              {link.label}
            </Link>
          );
        })}
        <button type="button" onClick={signOut} className="ml-auto rounded-full px-3.5 py-1.5 text-sm text-muted hover:bg-sunken">
          Sign out
        </button>
      </nav>
    </header>
  );
}
