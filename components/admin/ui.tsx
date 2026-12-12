import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 focus-visible:border-ink";
export const labelCls = "mb-1.5 block text-sm font-medium text-ink";

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[var(--radius)] border border-line bg-surface p-5 sm:p-6", className)}>
      {title ? <h2 className="mb-4 text-lg font-semibold text-ink">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Notice({
  kind = "info",
  children,
}: {
  kind?: "info" | "success" | "error" | "warn";
  children: ReactNode;
}) {
  const styles = {
    info: "border-line bg-sunken text-body",
    success: "border-green-300 bg-green-50 text-green-900",
    error: "border-red-300 bg-red-50 text-red-900",
    warn: "border-amber-300 bg-amber-50 text-amber-900",
  } as const;
  return (
    <p role={kind === "error" ? "alert" : "status"} className={cn("rounded-lg border px-4 py-3 text-sm", styles[kind])}>
      {children}
    </p>
  );
}

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-sunken"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-orange transition-all duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}
