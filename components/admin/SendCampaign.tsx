"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { adminFetch, runCampaign, type SendProgress } from "@/components/admin/api";
import { Card, Notice, ProgressBar, inputCls, labelCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { renderMessage, smsSegments } from "@/lib/personalise";

type Channel = "sms" | "whatsapp";

interface Status {
  sms: boolean;
  smsSandbox: boolean;
  whatsapp: boolean;
  whatsappTemplatePreview: string | null;
}

interface Preview {
  count: number;
  samples: Array<{ to: string; name: string; text: string }>;
}

type Phase = "compose" | "confirm" | "sending" | "done";

/** Shows what a WhatsApp client will see, using the template text if you've told us it. */
function whatsappView(templatePreview: string | null, name: string, offer: string): string {
  if (!templatePreview) return `Hi ${name}, ${offer}`;
  return templatePreview.replace(/\{\{\s*1\s*\}\}/g, name).replace(/\{\{\s*2\s*\}\}/g, offer);
}

export function SendCampaign() {
  const [status, setStatus] = useState<Status | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [activeClients, setActiveClients] = useState<number | null>(null);

  const [channel, setChannel] = useState<Channel>("sms");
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, c] = await Promise.all([
        adminFetch<Status>("/api/admin/status"),
        adminFetch<{ clients: Array<{ tags: string[]; opted_out: boolean }> }>("/api/admin/clients"),
      ]);
      if (cancelled) return;
      if (s.ok) {
        setStatus(s.data);
        if (!s.data.sms && s.data.whatsapp) setChannel("whatsapp");
      }
      if (c.ok) {
        const active = c.data.clients.filter((x) => !x.opted_out);
        setActiveClients(active.length);
        setTags([...new Set(active.flatMap((x) => x.tags))].sort((a, b) => a.localeCompare(b)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Don't let the tab close in the middle of a send without a warning.
  useEffect(() => {
    if (phase !== "sending") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  const channelReady = channel === "sms" ? status?.sms : status?.whatsapp;
  const sample = useMemo(() => renderMessage(body, { name: "Wanjiru" }), [body]);
  const sms = useMemo(() => smsSegments(sample), [sample]);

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

  async function sendTest() {
    setBusy(true);
    setError("");
    setInfo("");
    const res = await adminFetch("/api/admin/test", { json: { channel, phone: testPhone, name: testName, body } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setInfo("Test message sent. Check that phone.");
  }

  async function checkAudience() {
    setBusy(true);
    setError("");
    setInfo("");
    const res = await adminFetch<Preview>("/api/admin/campaigns", { json: { preview: true, channel, body, tag } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setPreview(res.data);
    setPhase("confirm");
  }

  async function startSending() {
    setBusy(true);
    setError("");
    const created = await adminFetch<{ id: string; count: number }>("/api/admin/campaigns", {
      json: { channel, body, tag, name },
    });
    setBusy(false);
    if (!created.ok) return setError(created.message);
    setCampaignId(created.data.id);
    setTotal(created.data.count);
    setProgress({ sent: 0, failed: 0, remaining: created.data.count });
    setPaused(false);
    await drive(created.data.id);
  }

  async function drive(id: string) {
    stopRef.current = false;
    setPaused(false);
    setPhase("sending");
    const result = await runCampaign(id, setProgress, () => stopRef.current);
    if (result.error) setError(`Sending stopped: ${result.error} You can continue it from History.`);
    if (result.finished) setPhase("done");
    else {
      setPaused(true);
      setPhase("done");
    }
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
      <Card title="Sending…">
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
        {error ? (
          <div className="mt-3">
            <Notice kind="error">{error}</Notice>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          {paused ? (
            <button type="button" onClick={() => void drive(campaignId)} className={buttonStyles("primary", "md")}>
              Continue sending
            </button>
          ) : null}
          <a href="/admin/history" className={buttonStyles("outline", "md")}>
            See history
          </a>
          <button type="button" onClick={reset} className={buttonStyles("dark", "md")}>
            Write another message
          </button>
        </div>
      </Card>
    );
  }

  if (phase === "confirm" && preview) {
    return (
      <div className="space-y-5">
        <Card title="Check before sending">
          <p className="text-sm text-body">
            This will send <strong>{preview.count}</strong> {channel === "sms" ? "SMS" : "WhatsApp"} message
            {preview.count === 1 ? "" : "s"}
            {tag ? ` to the “${tag}” group` : " to all your clients"}. Clients who opted out are left out.
          </p>
          <p className="mt-4 text-sm font-medium text-ink">How it will look for the first few:</p>
          <ul className="mt-2 space-y-2">
            {preview.samples.map((s, i) => (
              <li key={i} className="rounded-lg border border-line bg-canvas p-3 text-sm text-body">
                <span className="mb-1 block text-xs font-medium text-muted">To {s.to}</span>
                <span className="whitespace-pre-wrap">
                  {channel === "whatsapp" ? whatsappView(status?.whatsappTemplatePreview ?? null, s.name, s.text) : s.text}
                </span>
              </li>
            ))}
          </ul>
          {channel === "sms" && sms.segments > 1 ? (
            <div className="mt-3">
              <Notice kind="warn">
                This is {sms.segments} SMS parts per client, and you pay for each part. Shorter costs less.
              </Notice>
            </div>
          ) : null}
          {error ? (
            <div className="mt-3">
              <Notice kind="error">{error}</Notice>
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={startSending} className={buttonStyles("primary", "md")}>
              {busy ? "Starting…" : `Send to ${preview.count} client${preview.count === 1 ? "" : "s"} now`}
            </button>
            <button type="button" disabled={busy} onClick={() => setPhase("compose")} className={buttonStyles("outline", "md")}>
              Back and edit
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Send a message</h1>
        <p className="mt-1 text-sm text-muted">
          Write once. Each client gets it with their own name.
          {activeClients !== null ? ` You have ${activeClients} clients you can message.` : ""}
        </p>
      </div>

      {status && !status.sms && !status.whatsapp ? (
        <Notice kind="warn">
          Neither SMS nor WhatsApp is connected yet, so you can write and preview messages but not send them. See the
          set-up checklist on the Overview page.
        </Notice>
      ) : null}

      <Card>
        <fieldset>
          <legend className={labelCls}>How should it go out?</legend>
          <div className="flex flex-wrap gap-3">
            {(["sms", "whatsapp"] as const).map((c) => {
              const ready = c === "sms" ? status?.sms : status?.whatsapp;
              return (
                <label
                  key={c}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${
                    channel === c ? "border-ink bg-ink text-white" : "border-line bg-surface text-body"
                  }`}
                >
                  <input
                    type="radio"
                    name="channel"
                    value={c}
                    checked={channel === c}
                    onChange={() => setChannel(c)}
                    className="sr-only"
                  />
                  {c === "sms" ? "SMS" : "WhatsApp"}
                  {status && !ready ? <span className="text-xs opacity-70">(not connected)</span> : null}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="audience" className={labelCls}>
              Who gets it?
            </label>
            <select id="audience" value={tag} onChange={(e) => setTag(e.target.value)} className={inputCls}>
              <option value="">All my clients</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  Only the “{t}” group
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="campaign-name" className={labelCls}>
              Label for your records (optional)
            </label>
            <input
              id="campaign-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder="December uniform offer"
            />
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="message" className="text-sm font-medium text-ink">
              Your message
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => insertName("{name}")} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:bg-sunken">
                + Their name
              </button>
              <button type="button" onClick={() => insertName("{first_name}")} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:bg-sunken">
                + First name only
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
              channel === "sms"
                ? "Hi {name}, this week only: 10% off all embroidered polos. Call or WhatsApp 0714 282 240. Threadcore Studios"
                : "we have 10% off all embroidered polos this week. Message us to order."
            }
          />
          <p className="mt-1.5 text-xs text-muted">
            {channel === "sms" ? (
              <>
                About {sms.length} characters · {sms.segments} SMS part{sms.segments === 1 ? "" : "s"} per client.
              </>
            ) : (
              <>
                WhatsApp starts with your approved template, which already says “Hi” and the name. Write only the offer
                itself here.
              </>
            )}{" "}
            No name saved? They are greeted as “there”.
          </p>
          {body.trim() ? (
            <p className="mt-3 rounded-lg bg-sunken px-3 py-2 text-sm text-body">
              <span className="text-xs font-medium text-muted">Example for “Wanjiru”: </span>
              {channel === "whatsapp" ? whatsappView(status?.whatsappTemplatePreview ?? null, "Wanjiru", sample) : sample}
            </p>
          ) : null}
        </div>
      </Card>

      <Card title="Try it on your own phone first">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="test-phone" className={labelCls}>
              Your number
            </label>
            <input id="test-phone" inputMode="tel" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className={inputCls} placeholder="0714 282 240" />
          </div>
          <div>
            <label htmlFor="test-name" className={labelCls}>
              Name to show
            </label>
            <input id="test-name" value={testName} onChange={(e) => setTestName(e.target.value)} className={inputCls} placeholder="Your name" />
          </div>
          <button
            type="button"
            onClick={sendTest}
            disabled={busy || !channelReady || body.trim().length < 5 || !testPhone.trim()}
            className={buttonStyles("outline", "md")}
          >
            Send test
          </button>
        </div>
      </Card>

      {error ? <Notice kind="error">{error}</Notice> : null}
      {info ? <Notice kind="success">{info}</Notice> : null}

      <div>
        <button
          type="button"
          onClick={checkAudience}
          disabled={busy || body.trim().length < 5 || !channelReady}
          className={buttonStyles("primary", "lg")}
        >
          {busy ? "Checking…" : "Preview and check"}
        </button>
        <p className="mt-2 text-xs text-muted">Nothing is sent to your clients until you confirm on the next screen.</p>
      </div>
    </div>
  );
}
