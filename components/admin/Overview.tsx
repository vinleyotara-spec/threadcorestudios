"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";

interface Status {
  database: boolean;
  whatsappApi: boolean;
}

interface OfferSummary {
  id: string;
  name: string;
  mode: "manual" | "api";
  created_at: string;
  total: number;
  queued: number;
  sent: number;
  failed: number;
  skipped: number;
}

function Stat({ value, label, href, cta }: { value: number | string; label: string; href: string; cta: string }) {
  return (
    <Card>
      <p className="text-3xl font-semibold text-ink">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
      <Link href={href} className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
        {cta} →
      </Link>
    </Card>
  );
}

export function Overview() {
  const [status, setStatus] = useState<Status | null>(null);
  const [clients, setClients] = useState<number | null>(null);
  const [newEnquiries, setNewEnquiries] = useState<number | null>(null);
  const [offers, setOffers] = useState<OfferSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, c, e, o] = await Promise.all([
        adminFetch<Status>("/api/admin/status"),
        adminFetch<{ clients: Array<{ opted_out: boolean }> }>("/api/admin/clients"),
        adminFetch<{ quotes: Array<{ status: string }>; messages: Array<{ status: string }> }>("/api/admin/enquiries"),
        adminFetch<{ campaigns: OfferSummary[] }>("/api/admin/campaigns"),
      ]);
      if (cancelled) return;
      if (s.ok) setStatus(s.data);
      if (c.ok) setClients(c.data.clients.filter((x) => !x.opted_out).length);
      if (e.ok) {
        setNewEnquiries(
          e.data.quotes.filter((q) => q.status === "new").length + e.data.messages.filter((m) => m.status === "new").length,
        );
      }
      if (o.ok) setOffers(o.data.campaigns.slice(0, 4));
      const firstError = [s, c, e, o].find((r) => !r.ok);
      if (firstError && !firstError.ok) setError(firstError.message);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Your enquiries, clients and WhatsApp offers in one place.</p>
        </div>
        <Link href="/admin/send" className={buttonStyles("primary", "md")}>
          Send an offer
        </Link>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={newEnquiries ?? "–"} label="new enquiries from the website" href="/admin/enquiries" cta="Open enquiries" />
        <Stat value={clients ?? "–"} label="clients you can message" href="/admin/clients" cta="Manage clients" />
        <Stat
          value={offers ? offers.reduce((sum, o) => sum + o.sent, 0) : "–"}
          label="messages sent in your recent offers"
          href="/admin/history"
          cta="See history"
        />
      </div>

      <Card title="Recent offers">
        {offers && offers.length === 0 ? (
          <p className="text-sm text-muted">
            No offers yet. <Link href="/admin/send" className="text-accent hover:underline">Send your first one</Link>.
          </p>
        ) : null}
        <ul className="divide-y divide-line">
          {offers?.map((o) => {
            const waiting = o.queued;
            return (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{o.name}</p>
                  <p className="text-xs text-muted">
                    {o.mode === "manual" ? "One by one" : "Automatic"} · {new Date(o.created_at).toLocaleDateString("en-KE", { dateStyle: "medium" })} ·{" "}
                    {o.sent} of {o.total} sent
                  </p>
                </div>
                {waiting > 0 ? (
                  <Link
                    href={o.mode === "manual" ? `/admin/offer?id=${o.id}` : "/admin/history"}
                    className={buttonStyles("outline", "md")}
                  >
                    Continue ({waiting} left)
                  </Link>
                ) : (
                  <span className="text-xs font-medium text-green-700">Finished</span>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Set-up">
        {status ? (
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2">
              <span aria-hidden className={status.database ? "text-green-700" : "text-amber-700"}>●</span>
              <span>
                <strong className="text-ink">Database:</strong>{" "}
                {status.database ? "connected." : "not connected. Add the Supabase variables in Vercel."}
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden className="text-green-700">●</span>
              <span>
                <strong className="text-ink">WhatsApp one by one:</strong> ready. Messages open on your phone with the
                client&rsquo;s name filled in; you press send.
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden className={status.whatsappApi ? "text-green-700" : "text-amber-700"}>●</span>
              <span>
                <strong className="text-ink">WhatsApp automatic:</strong>{" "}
                {status.whatsappApi
                  ? "connected through the WhatsApp Business API."
                  : "not connected yet. Needs Meta Business approval and an approved template (see README)."}
              </span>
            </li>
          </ul>
        ) : (
          <p className="text-sm text-muted">Checking…</p>
        )}
      </Card>
    </div>
  );
}
