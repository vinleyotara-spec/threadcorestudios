"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice, ProgressBar, inputCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { chatLink, formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

type Status = "queued" | "sending" | "sent" | "failed" | "skipped";

interface ClientRef {
  name: string;
  preferred_name: string | null;
  opted_out: boolean;
}

interface Message {
  id: string;
  phone: string;
  rendered: string;
  status: Status;
  clients: ClientRef | ClientRef[] | null;
}

interface Offer {
  id: string;
  name: string;
  mode: "manual" | "api";
}

function clientOf(m: Message): ClientRef | null {
  return Array.isArray(m.clients) ? (m.clients[0] ?? null) : m.clients;
}

function who(m: Message): string {
  const c = clientOf(m);
  return c?.name || c?.preferred_name || formatPhone(m.phone);
}

const chip: Record<Status, string> = {
  queued: "bg-sunken text-muted",
  sending: "bg-sunken text-muted",
  sent: "bg-green-100 text-green-900",
  failed: "bg-red-100 text-red-900",
  skipped: "bg-gray-200 text-gray-700",
};
const chipLabel: Record<Status, string> = {
  queued: "Waiting",
  sending: "Waiting",
  sent: "Sent",
  failed: "Failed",
  skipped: "Skipped",
};

export function ManualSender() {
  const id = useSearchParams().get("id") ?? "";
  const [offer, setOffer] = useState<Offer | null>(null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [opened, setOpened] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      const res = await adminFetch<{ campaign: Offer; messages: Message[] }>(`/api/admin/campaigns/${id}/manual`);
      if (cancelled) return;
      if (res.ok) {
        setOffer(res.data.campaign);
        setMessages(res.data.messages);
      } else {
        setError(res.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const current = useMemo(() => messages?.find((m) => m.status === "queued") ?? null, [messages]);
  const done = (messages ?? []).filter((m) => m.status === "sent" || m.status === "skipped").length;
  const sent = (messages ?? []).filter((m) => m.status === "sent").length;
  const total = messages?.length ?? 0;

  async function mark(message: Message, status: "sent" | "skipped" | "queued") {
    setBusy(true);
    const res = await adminFetch(`/api/admin/campaigns/${id}/manual`, { json: { logId: message.id, status } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setError("");
    setOpened(null);
    setMessages((list) => list?.map((m) => (m.id === message.id ? { ...m, status } : m)) ?? null);
  }

  if (!id) return <Notice kind="error">No offer chosen. Open it from History.</Notice>;
  if (error && !messages) return <Notice kind="error">{error}</Notice>;
  if (!messages || !offer) return <p className="text-sm text-muted">Loading…</p>;

  const currentClient = current ? clientOf(current) : null;
  const draft = current ? (drafts[current.id] ?? current.rendered) : "";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Sending one by one</p>
        <h1 className="text-2xl font-semibold text-ink">{offer.name}</h1>
        <div className="mt-3">
          <ProgressBar done={done} total={total} />
        </div>
        <p className="mt-2 text-sm text-body">
          {sent} sent · {done} of {total} done
          {total - done > 0 ? ` · ${total - done} to go` : ""}
        </p>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}

      {current ? (
        <Card className="border-2 border-ink/80">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-muted">Next up</p>
              <h2 className="text-xl font-semibold text-ink">{who(current)}</h2>
              <p className="text-sm text-muted">{formatPhone(current.phone)}</p>
            </div>
            <span className="text-xs text-muted">
              {done + 1} of {total}
            </span>
          </div>

          {currentClient?.opted_out ? (
            <div className="mt-4">
              <Notice kind="warn">This client has opted out since the offer was prepared. Skip them.</Notice>
            </div>
          ) : null}

          <label htmlFor="draft" className="mt-4 block text-xs font-medium text-muted">
            Message (you can add a personal line before sending)
          </label>
          <textarea
            id="draft"
            rows={5}
            value={draft}
            onChange={(e) => setDrafts((d) => ({ ...d, [current.id]: e.target.value }))}
            className={cn(inputCls, "mt-1 bg-[#e7f8e5]")}
          />

          <div className="mt-4 flex flex-wrap gap-2">
            {!currentClient?.opted_out ? (
              <a
                href={chatLink(current.phone, draft)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(current.id)}
                className={buttonStyles(opened === current.id ? "outline" : "primary", "lg")}
              >
                {opened === current.id ? "Open WhatsApp again" : "Open WhatsApp"}
              </a>
            ) : null}
            {opened === current.id ? (
              <button type="button" disabled={busy} onClick={() => mark(current, "sent")} className={buttonStyles("dark", "lg")}>
                ✓ Sent – next client
              </button>
            ) : null}
            <button type="button" disabled={busy} onClick={() => mark(current, "skipped")} className={buttonStyles("ghost", "lg")}>
              Skip
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            WhatsApp opens with the message typed. Press send there, come back here and tap <strong>Sent – next client</strong>.
          </p>
        </Card>
      ) : (
        <Card title="All done 🎉">
          <p className="text-sm text-body">
            You sent {sent} message{sent === 1 ? "" : "s"}
            {done - sent > 0 ? ` and skipped ${done - sent}` : ""}.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/admin/send" className={buttonStyles("primary", "md")}>Send another offer</Link>
            <Link href="/admin/history" className={buttonStyles("outline", "md")}>See history</Link>
          </div>
        </Card>
      )}

      <Card title="Everyone in this offer">
        <ul className="divide-y divide-line">
          {messages.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{who(m)}</p>
                <p className="text-xs text-muted">{formatPhone(m.phone)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", chip[m.status])}>{chipLabel[m.status]}</span>
                {m.status === "sent" || m.status === "skipped" ? (
                  <button type="button" disabled={busy} onClick={() => mark(m, "queued")} className="rounded-full px-2.5 py-1 text-xs text-muted hover:bg-sunken">
                    Undo
                  </button>
                ) : (
                  <a
                    href={chatLink(m.phone, drafts[m.id] ?? m.rendered)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpened(m.id)}
                    className="rounded-full px-2.5 py-1 text-xs font-medium text-accent hover:bg-sunken"
                  >
                    Open
                  </a>
                )}
                {opened === m.id && m.id !== current?.id && m.status === "queued" ? (
                  <button type="button" disabled={busy} onClick={() => mark(m, "sent")} className="rounded-full bg-ink px-2.5 py-1 text-xs font-medium text-white">
                    Mark sent
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
