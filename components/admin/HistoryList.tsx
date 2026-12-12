"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminFetch, runCampaign } from "@/components/admin/api";
import { Card, Notice, ProgressBar } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { formatPhone } from "@/lib/phone";

interface Campaign {
  id: string;
  name: string;
  mode: "manual" | "api";
  body: string;
  tag: string | null;
  created_at: string;
  total: number;
  queued: number;
  sending: number;
  sent: number;
  failed: number;
  skipped: number;
}

interface Failure {
  id: string;
  phone: string;
  error: string | null;
  clients: { name: string; preferred_name: string | null } | Array<{ name: string; preferred_name: string | null }> | null;
}

export function HistoryList() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await adminFetch<{ campaigns: Campaign[] }>("/api/admin/campaigns");
    if (res.ok) {
      setCampaigns(res.data.campaigns);
      setError("");
    } else {
      setError(res.message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await adminFetch<{ campaigns: Campaign[] }>("/api/admin/campaigns");
      if (cancelled) return;
      if (res.ok) setCampaigns(res.data.campaigns);
      else setError(res.message);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">History</h1>
          <p className="mt-1 text-sm text-muted">Every offer you have sent, and who got it.</p>
        </div>
        <Link href="/admin/send" className={buttonStyles("primary", "md")}>Send an offer</Link>
      </div>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {campaigns === null && !error ? <p className="text-sm text-muted">Loading…</p> : null}
      {campaigns && campaigns.length === 0 ? <p className="text-sm text-muted">Nothing sent yet.</p> : null}
      {campaigns?.map((c) => (
        <CampaignCard key={c.id} campaign={c} onChanged={() => void load()} />
      ))}
    </div>
  );
}

function CampaignCard({ campaign: c, onChanged }: { campaign: Campaign; onChanged: () => void }) {
  const [running, setRunning] = useState(false);
  const [live, setLive] = useState<{ sent: number; failed: number } | null>(null);
  const [failures, setFailures] = useState<Failure[] | null>(null);
  const [message, setMessage] = useState("");
  const stopRef = useRef(false);

  const waiting = c.queued + c.sending;
  const date = new Date(c.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });

  async function sendWaiting() {
    stopRef.current = false;
    setRunning(true);
    setMessage("");
    const result = await runCampaign(c.id, (p) => setLive({ sent: p.sent, failed: p.failed }), () => stopRef.current);
    setRunning(false);
    setLive(null);
    if (result.error) setMessage(result.error);
    onChanged();
  }

  async function retryFailed() {
    setMessage("");
    const res = await adminFetch<{ requeued: number }>(`/api/admin/campaigns/${c.id}/retry`, { json: {} });
    if (!res.ok) return setMessage(res.message);
    if (res.data.requeued === 0) return setMessage("Nothing to retry.");
    setFailures(null);
    await sendWaiting();
  }

  async function toggleFailures() {
    if (failures) return setFailures(null);
    const res = await adminFetch<{ failures: Failure[] }>(`/api/admin/campaigns/${c.id}`);
    if (res.ok) setFailures(res.data.failures);
    else setMessage(res.message);
  }

  async function remove() {
    if (!window.confirm(`Delete “${c.name}” from your history? Your clients are not affected.`)) return;
    const res = await adminFetch(`/api/admin/campaigns/${c.id}`, { method: "DELETE" });
    if (!res.ok) return setMessage(res.message);
    onChanged();
  }

  const done = c.sent + c.failed + c.skipped + (live ? live.sent + live.failed : 0);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink">{c.name}</h2>
          <p className="text-xs text-muted">
            {c.mode === "manual" ? "One by one from your phone" : "Automatic"} · {date}
            {c.tag ? ` · group “${c.tag}”` : " · all clients"}
          </p>
        </div>
        <p className="text-sm text-body">
          <strong>{c.sent + (live?.sent ?? 0)}</strong> of {c.total} sent
          {c.skipped > 0 ? <span className="text-muted"> · {c.skipped} skipped</span> : null}
          {c.failed > 0 ? <span className="text-red-700"> · {c.failed} failed</span> : null}
          {waiting > 0 && !running ? <span className="text-amber-800"> · {waiting} waiting</span> : null}
        </p>
      </div>

      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-sunken px-3 py-2 text-sm text-body">{c.body}</p>

      {running ? (
        <div className="mt-3">
          <ProgressBar done={done} total={c.total} />
          <button type="button" onClick={() => (stopRef.current = true)} className={buttonStyles("outline", "md", "mt-3")}>
            Stop after this batch
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {c.mode === "manual" ? (
            <Link href={`/admin/offer?id=${c.id}`} className={buttonStyles(waiting > 0 ? "primary" : "outline", "md")}>
              {waiting > 0 ? `Continue (${waiting} left)` : "See who got it"}
            </Link>
          ) : (
            <>
              {waiting > 0 ? (
                <button type="button" onClick={sendWaiting} className={buttonStyles("primary", "md")}>
                  Send the {waiting} waiting
                </button>
              ) : null}
              {c.failed > 0 ? (
                <>
                  <button type="button" onClick={retryFailed} className={buttonStyles("dark", "md")}>Retry failed</button>
                  <button type="button" onClick={toggleFailures} className={buttonStyles("outline", "md")}>
                    {failures ? "Hide failures" : "Why did they fail?"}
                  </button>
                </>
              ) : null}
            </>
          )}
          <button type="button" onClick={remove} className="ml-auto rounded-full px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
            Delete
          </button>
        </div>
      )}

      {message ? <div className="mt-3"><Notice kind="error">{message}</Notice></div> : null}

      {failures ? (
        <ul className="mt-3 divide-y divide-line text-sm">
          {failures.map((f) => {
            const client = Array.isArray(f.clients) ? f.clients[0] : f.clients;
            return (
              <li key={f.id} className="py-2">
                <span className="font-medium text-ink">{client?.name || formatPhone(f.phone)}</span>
                <span className="text-muted"> {formatPhone(f.phone)}</span>
                <span className="block text-red-700">{f.error}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </Card>
  );
}
