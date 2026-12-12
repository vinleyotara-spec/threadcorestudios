"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";

interface Status {
  database: boolean;
  sms: boolean;
  smsSandbox: boolean;
  smsSenderId: string | null;
  whatsapp: boolean;
}

function Row({ label, ready, detail }: { label: string; ready: boolean; detail: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span
        aria-hidden
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${ready ? "bg-green-600" : "bg-amber-500"}`}
      />
      <div>
        <p className="text-sm font-medium text-ink">
          {label}: {ready ? "connected" : "not connected yet"}
        </p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
    </li>
  );
}

export function Overview() {
  const [status, setStatus] = useState<Status | null>(null);
  const [clientCount, setClientCount] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, c] = await Promise.all([
        adminFetch<Status>("/api/admin/status"),
        adminFetch<{ clients: Array<{ opted_out: boolean }> }>("/api/admin/clients"),
      ]);
      if (cancelled) return;
      if (s.ok) setStatus(s.data);
      else setError(s.message);
      if (c.ok) setClientCount(c.data.clients.filter((x) => !x.opted_out).length);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Message your clients</h1>
        <p className="mt-1 text-sm text-muted">
          Send offers by SMS or WhatsApp, each one addressed to the client by name.
        </p>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}

      <Card title="Set-up checklist">
        {status ? (
          <ul className="divide-y divide-line">
            <Row
              label="Database"
              ready={status.database}
              detail={status.database ? "Your client list is stored securely in Supabase." : "Add the Supabase variables in Vercel."}
            />
            <Row
              label="SMS (Africa's Talking)"
              ready={status.sms}
              detail={
                status.sms
                  ? status.smsSandbox
                    ? "Sandbox mode: messages are not delivered to real phones."
                    : status.smsSenderId
                      ? `Messages are sent as ${status.smsSenderId}.`
                      : "Messages are sent from a shared number. Ask Africa's Talking for a sender name to show THREADCORE."
                  : "Add AT_USERNAME and AT_API_KEY in Vercel."
              }
            />
            <Row
              label="WhatsApp Business"
              ready={status.whatsapp}
              detail={
                status.whatsapp
                  ? "Messages go out using your approved template."
                  : "Needs a Meta access token, phone number ID and an approved template. See the setup guide."
              }
            />
          </ul>
        ) : (
          <p className="text-sm text-muted">Checking…</p>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-3xl font-semibold text-ink">{clientCount ?? "–"}</p>
          <p className="mt-1 text-sm text-muted">clients you can message</p>
          <Link href="/admin/clients" className={buttonStyles("outline", "md", "mt-4")}>
            Manage clients
          </Link>
        </Card>
        <Card>
          <p className="text-sm font-medium text-ink">Ready with an offer?</p>
          <p className="mt-1 text-sm text-muted">Write it once and every client gets it with their own name.</p>
          <Link href="/admin/send" className={buttonStyles("primary", "md", "mt-4")}>
            Send a message
          </Link>
        </Card>
        <Card>
          <p className="text-sm font-medium text-ink">What went out?</p>
          <p className="mt-1 text-sm text-muted">See who got each message, and retry any that failed.</p>
          <Link href="/admin/history" className={buttonStyles("outline", "md", "mt-4")}>
            View history
          </Link>
        </Card>
      </div>
    </div>
  );
}
