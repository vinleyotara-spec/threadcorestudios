"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice, inputCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { chatLink, formatPhone, normalisePhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

interface Quote {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  customer_type: string;
  service_category: string;
  product: string;
  quantity: number;
  customisation_method: string;
  description: string;
  delivery_date: string;
  artwork_url: string | null;
  status: string;
  created_at: string;
}

interface ContactMessage {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
}

const QUOTE_STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Quote sent" },
  { value: "won", label: "Won (order)" },
  { value: "lost", label: "Lost" },
  { value: "closed", label: "Closed" },
];
const MESSAGE_STATUSES = [
  { value: "new", label: "New" },
  { value: "replied", label: "Replied" },
  { value: "closed", label: "Closed" },
];

const statusColour: Record<string, string> = {
  new: "bg-orange/20 text-accent-strong",
  contacted: "bg-blue-100 text-blue-900",
  replied: "bg-blue-100 text-blue-900",
  quoted: "bg-purple-100 text-purple-900",
  won: "bg-green-100 text-green-900",
  lost: "bg-gray-200 text-gray-700",
  closed: "bg-gray-200 text-gray-700",
};

function firstName(full: string) {
  return full.trim().split(/\s+/)[0] || "there";
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
}

function titleCase(slug: string) {
  return slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function EnquiriesInbox() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [tab, setTab] = useState<"quotes" | "messages">("quotes");
  const [filter, setFilter] = useState("open");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await adminFetch<{ quotes: Quote[]; messages: ContactMessage[] }>("/api/admin/enquiries");
      if (cancelled) return;
      if (res.ok) {
        setQuotes(res.data.quotes);
        setMessages(res.data.messages);
      } else {
        setError(res.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const closed = useMemo(() => new Set(["won", "lost", "closed"]), []);
  const keep = (status: string) =>
    filter === "all" ? true : filter === "open" ? !closed.has(status) : status === filter;

  const shownQuotes = (quotes ?? []).filter((q) => keep(q.status));
  const shownMessages = (messages ?? []).filter((m) => keep(m.status));
  const newQuotes = (quotes ?? []).filter((q) => q.status === "new").length;
  const newMessages = (messages ?? []).filter((m) => m.status === "new").length;

  async function setStatus(kind: "quote" | "message", id: string, status: string) {
    const res = await adminFetch(`/api/admin/enquiries/${id}`, { method: "PATCH", json: { kind, status } });
    if (!res.ok) return setError(res.message);
    setError("");
    if (kind === "quote") setQuotes((list) => list?.map((q) => (q.id === id ? { ...q, status } : q)) ?? null);
    else setMessages((list) => list?.map((m) => (m.id === id ? { ...m, status } : m)) ?? null);
  }

  async function saveAsClient(name: string, phone: string, group: string) {
    const res = await adminFetch("/api/admin/clients", {
      json: { name, phone, tags: ["Website enquiry", group].filter(Boolean) },
    });
    if (res.ok) setNotice(`${name} is now in your clients.`);
    else if (res.message.includes("already")) setNotice(`${name} is already in your clients.`);
    else setError(res.message);
  }

  async function openArtwork(id: string) {
    const res = await adminFetch<{ url: string }>(`/api/admin/enquiries/${id}`);
    if (res.ok) window.open(res.data.url, "_blank", "noopener");
    else setError(res.message);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Enquiries</h1>
        <p className="mt-1 text-sm text-muted">Quote requests and messages sent through your website.</p>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="flex rounded-full border border-line bg-surface p-1">
          {(
            [
              ["quotes", `Quote requests${newQuotes ? ` (${newQuotes} new)` : ""}`],
              ["messages", `Messages${newMessages ? ` (${newMessages} new)` : ""}`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium",
                tab === key ? "bg-ink text-white" : "text-body hover:bg-sunken",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <select aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} max-w-[12rem]`}>
          <option value="open">Still open</option>
          <option value="all">Everything</option>
          {(tab === "quotes" ? QUOTE_STATUSES : MESSAGE_STATUSES).map((s) => (
            <option key={s.value} value={s.value}>
              Only “{s.label}”
            </option>
          ))}
        </select>
      </div>

      {quotes === null && !error ? <p className="text-sm text-muted">Loading…</p> : null}

      {tab === "quotes" ? (
        <div className="space-y-4">
          {quotes && shownQuotes.length === 0 ? <p className="text-sm text-muted">Nothing here.</p> : null}
          {shownQuotes.map((q) => {
            const phone = normalisePhone(q.phone);
            const reply = `Hi ${firstName(q.full_name)}, thank you for your quote request for ${q.quantity} × ${q.product}. `;
            return (
              <Card key={q.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      {q.full_name} <span className="font-normal text-muted">· {titleCase(q.customer_type)}</span>
                    </h2>
                    <p className="text-xs text-muted">Received {when(q.created_at)}</p>
                  </div>
                  <select
                    aria-label={`Status for ${q.full_name}`}
                    value={q.status}
                    onChange={(e) => setStatus("quote", q.id, e.target.value)}
                    className={cn("rounded-full border-0 px-3 py-1.5 text-xs font-semibold", statusColour[q.status])}
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <div><dt className="text-muted">Product</dt><dd className="font-medium text-ink">{q.product} ({titleCase(q.service_category)})</dd></div>
                  <div><dt className="text-muted">Quantity</dt><dd className="font-medium text-ink">{q.quantity.toLocaleString("en-KE")}</dd></div>
                  <div><dt className="text-muted">Method</dt><dd className="text-ink">{titleCase(q.customisation_method)}</dd></div>
                  <div><dt className="text-muted">Needed by</dt><dd className="text-ink">{new Date(q.delivery_date).toLocaleDateString("en-KE", { dateStyle: "medium" })}</dd></div>
                  <div><dt className="text-muted">Phone</dt><dd className="text-ink">{phone ? formatPhone(phone) : q.phone}</dd></div>
                  {q.email ? <div><dt className="text-muted">Email</dt><dd className="break-all text-ink">{q.email}</dd></div> : null}
                </dl>
                <p className="mt-3 whitespace-pre-wrap rounded-lg bg-sunken px-3 py-2 text-sm text-body">{q.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {phone ? (
                    <a
                      href={chatLink(phone, reply)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => q.status === "new" && setStatus("quote", q.id, "contacted")}
                      className={buttonStyles("primary", "md")}
                    >
                      Reply on WhatsApp
                    </a>
                  ) : null}
                  <a href={`tel:${phone ? `+${phone}` : q.phone}`} className={buttonStyles("outline", "md")}>
                    Call
                  </a>
                  {q.email ? (
                    <a href={`mailto:${q.email}?subject=${encodeURIComponent(`Your quote: ${q.product}`)}`} className={buttonStyles("outline", "md")}>
                      Email
                    </a>
                  ) : null}
                  {q.artwork_url ? (
                    <button type="button" onClick={() => openArtwork(q.id)} className={buttonStyles("outline", "md")}>
                      View artwork
                    </button>
                  ) : null}
                  {phone ? (
                    <button
                      type="button"
                      onClick={() => saveAsClient(q.full_name, phone, titleCase(q.service_category))}
                      className={buttonStyles("ghost", "md")}
                    >
                      + Save as client
                    </button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {messages && shownMessages.length === 0 ? <p className="text-sm text-muted">Nothing here.</p> : null}
          {shownMessages.map((m) => {
            const phone = m.phone ? normalisePhone(m.phone) : null;
            return (
              <Card key={m.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">{m.full_name}</h2>
                    <p className="text-xs text-muted">
                      Received {when(m.created_at)} · {m.email}
                      {phone ? ` · ${formatPhone(phone)}` : ""}
                    </p>
                  </div>
                  <select
                    aria-label={`Status for ${m.full_name}`}
                    value={m.status}
                    onChange={(e) => setStatus("message", m.id, e.target.value)}
                    className={cn("rounded-full border-0 px-3 py-1.5 text-xs font-semibold", statusColour[m.status])}
                  >
                    {MESSAGE_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-3 whitespace-pre-wrap rounded-lg bg-sunken px-3 py-2 text-sm text-body">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {phone ? (
                    <a
                      href={chatLink(phone, `Hi ${firstName(m.full_name)}, thank you for your message. `)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => m.status === "new" && setStatus("message", m.id, "replied")}
                      className={buttonStyles("primary", "md")}
                    >
                      Reply on WhatsApp
                    </a>
                  ) : null}
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to Threadcore Studios")}`}
                    onClick={() => m.status === "new" && setStatus("message", m.id, "replied")}
                    className={buttonStyles(phone ? "outline" : "primary", "md")}
                  >
                    Reply by email
                  </a>
                  {phone ? (
                    <button type="button" onClick={() => saveAsClient(m.full_name, phone, "")} className={buttonStyles("ghost", "md")}>
                      + Save as client
                    </button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
