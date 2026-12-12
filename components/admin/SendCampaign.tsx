"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { adminFetch, runCampaign, type SendProgress } from "@/components/admin/api";
import type { SavedMessage } from "@/components/admin/SavedMessages";
import { Card, Notice, ProgressBar, inputCls, labelCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { renderMessage } from "@/lib/personalise";
import { cn } from "@/lib/utils";

type Mode = "manual" | "api";

interface Status {
  whatsappApi: boolean;
  whatsappTemplatePreview: string | null;
}

interface Preview {
  count: number;
  samples: Array<{ to: string; name: string; text: string }>;
}

type Phase = "compose" | "confirm" | "sending" | "done";

/** What an automatic (template) message looks like, using the template text if you've told us it. */
function templateView(templatePreview: string | null, name: string, offer: string): string {
  if (!templatePreview) return `Hi ${name}, ${offer}`;
  return templatePreview.replace(/\{\{\s*1\s*\}\}/g, name).replace(/\{\{\s*2\s*\}\}/g, offer);
}

export function SendCampaign() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState<Status | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [activeClients, setActiveClients] = useState<number | null>(null);
  const [saved, setSaved] = useState<SavedMessage[]>([]);

  const [mode, setMode] = useState<Mode>("manual");
  const [tag, setTag] = useState("");
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [testName, setTestName] = useState("");

  const [phase, setPhase] = useState<Phase>("compose");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [campaignId, setCampaignId] = useState("");
  const [progress, setProgress] = useState<SendProgress>({ sent: 0, failed: 0, remaining: 0 });
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [paused, setPaused] = useState(false);

  const stopRef = useRef(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const templateParam = searchParams.get("template");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, c, t] = await Promise.all([
        adminFetch<Status>("/api/admin/status"),
        adminFetch<{ clients: Array<{ tags: string[]; opted_out: boolean }> }>("/api/admin/clients"),
        adminFetch<{ templates: SavedMessage[] }>("/api/admin/templates"),
      ]);
      if (cancelled) return;
      if (s.ok) setStatus(s.data);
      if (c.ok) {
        const active = c.data.clients.filter((x) => !x.opted_out);
        setActiveClients(active.length);
        setTags([...new Set(active.flatMap((x) => x.tags))].sort((a, b) => a.localeCompare(b)));
      }
      if (t.ok) {
        setSaved(t.data.templates);
        const chosen = templateParam ? t.data.templates.find((x) => x.id === templateParam) : undefined;
        if (chosen) {
          setBody(chosen.body);
          setName(chosen.title);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [templateParam]);

  useEffect(() => {
    if (phase !== "sending") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  const apiReady = Boolean(status?.whatsappApi);
  const sample = useMemo(() => renderMessage(body, { name: "Wanjiru Kamau" }), [body]);
  const exampleView = mode === "api" ? templateView(status?.whatsappTemplatePreview ?? null, "Wanjiru Kamau", sample) : sample;

  function insertName(placeholder: string) {
    const el = textRef.current;
    if (!el) return setBody((b) => `${b}${placeholder}`);
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + placeholder + body.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + placeholder.length, start + placeholder.length);
    });
  }

  async function saveForLater() {
    const title = window.prompt("Give this message a short title:", name || "Offer");
    if (!title) return;
    const res = await adminFetch<{ id: string }>("/api/admin/templates", { json: { title, body } });
    if (!res.ok) return setError(res.message);
    setSaved((list) => [{ id: res.data.id, title, body }, ...list]);
    setInfo(`Saved as “${title}”.`);
  }

  async function sendTest() {
    setBusy(true);
    setError("");
    setInfo("");
    const res = await adminFetch("/api/admin/test", { json: { phone: testPhone, name: testName, body } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setInfo("Test message sent. Check that phone.");
  }

  async function checkAudience() {
    setBusy(true);
    setError("");
    setInfo("");
    const res = await adminFetch<Preview>("/api/admin/campaigns", { json: { preview: true, mode, body, tag } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setPreview(res.data);
    setPhase("confirm");
  }

  async function create() {
    setBusy(true);
    setError("");
    const created = await adminFetch<{ id: string; count: number }>("/api/admin/campaigns", {
      json: { mode, body, tag, name },
    });
    if (!created.ok) {
      setBusy(false);
      return setError(created.message);
    }
    if (mode === "manual") {
      router.push(`/admin/offer?id=${created.data.id}`);
      return;
    }
    setBusy(false);
    setCampaignId(created.data.id);
    setTotal(created.data.count);
    setProgress({ sent: 0, failed: 0, remaining: created.data.count });
    await drive(created.data.id);
  }

  async function drive(id: string) {
    stopRef.current = false;
    setPaused(false);
    setPhase("sending");
    const result = await runCampaign(id, setProgress, () => stopRef.current);
    if (result.error) setError(`Sending stopped: ${result.error} You can continue it from History.`);
    setPaused(!result.finished);
    setPhase("done");
  }

  function reset() {
    setPhase("compose");
    setPreview(null);
    setBody("");
    setName("");
    setCampaignId("");
    setError("");
    setInfo("");
    setPaused(false);
  }

  if (phase === "sending") {
    const done = progress.sent + progress.failed;
    return (
      <Card title="Sending automatically…">
        <ProgressBar done={done} total={total} />
        <p className="mt-3 text-sm text-body">
          {done} of {total} done · {progress.sent} sent{progress.failed ? ` · ${progress.failed} failed` : ""}
        </p>
        <p className="mt-1 text-sm text-muted">Keep this page open until it finishes.</p>
        <button type="button" onClick={() => (stopRef.current = true)} className={buttonStyles("outline", "md", "mt-4")}>
          Stop after this batch
        </button>
      </Card>
    );
  }

  if (phase === "done") {
    return (
      <Card title={paused ? "Sending paused" : "All done"}>
        <p className="text-sm text-body">
          {progress.sent} sent{progress.failed ? `, ${progress.failed} failed` : ""}
          {paused && progress.remaining > 0 ? `, ${progress.remaining} still waiting` : ""}.
        </p>
        {error ? <div className="mt-3"><Notice kind="error">{error}</Notice></div> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          {paused ? (
            <button type="button" onClick={() => void drive(campaignId)} className={buttonStyles("primary", "md")}>
              Continue sending
            </button>
          ) : null}
          <a href="/admin/history" className={buttonStyles("outline", "md")}>See history</a>
          <button type="button" onClick={reset} className={buttonStyles("dark", "md")}>Send another offer</button>
        </div>
      </Card>
    );
  }

  if (phase === "confirm" && preview) {
    return (
      <Card title="Check before you start">
        <p className="text-sm text-body">
          <strong>{preview.count}</strong> client{preview.count === 1 ? "" : "s"}
          {tag ? ` in the “${tag}” group` : ""} will get this offer{" "}
          {mode === "manual" ? (
            <>
              <strong>one by one from your phone</strong>. Next you&rsquo;ll see each client in turn: tap{" "}
              <em>Open WhatsApp</em>, press send, and move to the next.
            </>
          ) : (
            <>
              <strong>automatically</strong> through the WhatsApp Business API.
            </>
          )}{" "}
          Clients who opted out are left out.
        </p>
        <p className="mt-4 text-sm font-medium text-ink">How it reads for the first few:</p>
        <ul className="mt-2 space-y-2">
          {preview.samples.map((s, i) => (
            <li key={i} className="rounded-lg border border-line bg-[#e7f8e5] p-3 text-sm text-body">
              <span className="mb-1 block text-xs font-medium text-muted">To {s.to}</span>
              <span className="whitespace-pre-wrap">
                {mode === "api" ? templateView(status?.whatsappTemplatePreview ?? null, s.name, s.text) : s.text}
              </span>
            </li>
          ))}
        </ul>
        {error ? <div className="mt-3"><Notice kind="error">{error}</Notice></div> : null}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={create} className={buttonStyles("primary", "md")}>
            {busy ? "Getting ready…" : mode === "manual" ? `Start sending (${preview.count})` : `Send to ${preview.count} now`}
          </button>
          <button type="button" disabled={busy} onClick={() => setPhase("compose")} className={buttonStyles("outline", "md")}>
            Back and edit
          </button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Send an offer on WhatsApp</h1>
        <p className="mt-1 text-sm text-muted">
          Write it once; every client gets it with their own name.
          {activeClients !== null ? ` You have ${activeClients} clients you can message.` : ""}
        </p>
      </div>

      <Card>
        <fieldset>
          <legend className={labelCls}>How do you want to send it?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["manual", "One by one from my phone", "Each message opens in your WhatsApp with the name filled in. You press send. Free, personal, works now."],
                ["api", "Automatically", apiReady ? "Sent for you through the WhatsApp Business API, using your approved template." : "Needs the WhatsApp Business API (Meta approval). Not connected yet."],
              ] as const
            ).map(([value, title, text]) => {
              const disabled = value === "api" && !apiReady;
              return (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border p-4",
                    mode === value ? "border-ink bg-sunken" : "border-line bg-surface",
                    disabled && "cursor-not-allowed opacity-60",
                  )}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={value}
                    checked={mode === value}
                    disabled={disabled}
                    onChange={() => setMode(value)}
                    className="mt-1 accent-[var(--ink)]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{title}</span>
                    <span className="mt-0.5 block text-xs text-muted">{text}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="audience" className={labelCls}>Who gets it?</label>
            <select id="audience" value={tag} onChange={(e) => setTag(e.target.value)} className={inputCls}>
              <option value="">All my clients</option>
              {tags.map((t) => (
                <option key={t} value={t}>Only the “{t}” group</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="campaign-name" className={labelCls}>Label for your records (optional)</label>
            <input id="campaign-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="December polo offer" />
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="message" className="text-sm font-medium text-ink">Your message</label>
            <div className="flex flex-wrap gap-2">
              {saved.length > 0 ? (
                <select
                  aria-label="Use a saved message"
                  value=""
                  onChange={(e) => {
                    const chosen = saved.find((s) => s.id === e.target.value);
                    if (chosen) {
                      setBody(chosen.body);
                      if (!name) setName(chosen.title);
                    }
                  }}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink"
                >
                  <option value="">Use a saved message…</option>
                  {saved.map((s) => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              ) : null}
              <button type="button" onClick={() => insertName("{first_name}")} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:bg-sunken">
                + First name
              </button>
              <button type="button" onClick={() => insertName("{name}")} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:bg-sunken">
                + Full name
              </button>
            </div>
          </div>
          <textarea
            id="message"
            ref={textRef}
            rows={6}
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={inputCls}
            placeholder={
              mode === "manual"
                ? "Hi {first_name}, this week only we have 10% off all embroidered polos. Reply here to order."
                : "this week only we have 10% off all embroidered polos. Reply here to order."
            }
          />
          <p className="mt-1.5 text-xs text-muted">
            {mode === "api"
              ? "Your approved template already greets the client by name, so write only the offer here. "
              : ""}
            “Call them” names from your client list are used when set. No name saved? They&rsquo;re greeted as “there”.
          </p>
          {body.trim() ? (
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
              <p className="flex-1 rounded-lg bg-[#e7f8e5] px-3 py-2 text-sm text-body">
                <span className="block text-xs font-medium text-muted">Example for “Wanjiru Kamau”</span>
                <span className="whitespace-pre-wrap">{exampleView}</span>
              </p>
              <button type="button" onClick={saveForLater} disabled={body.trim().length < 5} className={buttonStyles("ghost", "md")}>
                Save for later
              </button>
            </div>
          ) : null}
        </div>
      </Card>

      {mode === "api" && apiReady ? (
        <Card title="Try it on your own phone first">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div>
              <label htmlFor="test-phone" className={labelCls}>Your number</label>
              <input id="test-phone" inputMode="tel" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className={inputCls} placeholder="0714 282 240" />
            </div>
            <div>
              <label htmlFor="test-name" className={labelCls}>Name to show</label>
              <input id="test-name" value={testName} onChange={(e) => setTestName(e.target.value)} className={inputCls} placeholder="Your name" />
            </div>
            <button type="button" onClick={sendTest} disabled={busy || body.trim().length < 5 || !testPhone.trim()} className={buttonStyles("outline", "md")}>
              Send test
            </button>
          </div>
        </Card>
      ) : null}

      {error ? <Notice kind="error">{error}</Notice> : null}
      {info ? <Notice kind="success">{info}</Notice> : null}

      <div>
        <button type="button" onClick={checkAudience} disabled={busy || body.trim().length < 5} className={buttonStyles("primary", "lg")}>
          {busy ? "Checking…" : "Preview and check"}
        </button>
        <p className="mt-2 text-xs text-muted">Nothing goes to your clients until you confirm on the next screen.</p>
      </div>
    </div>
  );
}
