"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice, inputCls, labelCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { renderMessage } from "@/lib/personalise";

export interface SavedMessage {
  id: string;
  title: string;
  body: string;
}

const STARTERS: Array<{ title: string; body: string }> = [
  {
    title: "New offer",
    body: "Hi {first_name}, this is Threadcore Studios. This week we have [offer]. Reply here to order or ask for a quote.",
  },
  {
    title: "Back-to-school uniforms",
    body: "Hi {first_name}, school opens soon. We make and embroider school uniforms, sweaters and PE kits. Send us your list and we'll quote the same day.",
  },
  {
    title: "Corporate branding",
    body: "Hi {first_name}, planning branded polos, caps or gifts for your team? We print and embroider with your logo. Reply with quantities for a quick quote.",
  },
  {
    title: "Thank you / reorder",
    body: "Hi {first_name}, thank you for working with Threadcore Studios. Need a reorder or something new? Just reply here.",
  },
];

export function SavedMessages() {
  const [items, setItems] = useState<SavedMessage[] | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await adminFetch<{ templates: SavedMessage[] }>("/api/admin/templates");
    if (res.ok) setItems(res.data.templates);
    else setError(res.message);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await adminFetch<{ templates: SavedMessage[] }>("/api/admin/templates");
      if (cancelled) return;
      if (res.ok) setItems(res.data.templates);
      else setError(res.message);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = editingId
      ? await adminFetch(`/api/admin/templates/${editingId}`, { method: "PATCH", json: { title, body } })
      : await adminFetch("/api/admin/templates", { json: { title, body } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setTitle("");
    setBody("");
    setEditingId(null);
    void load();
  }

  async function remove(item: SavedMessage) {
    if (!window.confirm(`Delete the saved message “${item.title}”?`)) return;
    const res = await adminFetch(`/api/admin/templates/${item.id}`, { method: "DELETE" });
    if (!res.ok) return setError(res.message);
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Saved messages</h1>
        <p className="mt-1 text-sm text-muted">
          Offers you send often. Load any of them on the{" "}
          <Link href="/admin/send" className="text-accent hover:underline">Send an offer</Link> page in one click.
        </p>
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}

      <Card title={editingId ? "Edit message" : "New saved message"}>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label htmlFor="tpl-title" className={labelCls}>Title (only you see this)</label>
            <input id="tpl-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={inputCls} placeholder="December polo offer" />
          </div>
          <div>
            <label htmlFor="tpl-body" className={labelCls}>Message</label>
            <textarea id="tpl-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} className={inputCls} placeholder="Hi {first_name}, …" />
            <p className="mt-1 text-xs text-muted">Use {"{name}"} or {"{first_name}"} where the client&rsquo;s name should go.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !title.trim() || body.trim().length < 5} className={buttonStyles("dark", "md")}>
              {editingId ? "Save changes" : "Save message"}
            </button>
            {editingId ? (
              <button type="button" onClick={() => { setEditingId(null); setTitle(""); setBody(""); }} className={buttonStyles("outline", "md")}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
        {!editingId && items && items.length === 0 ? (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-sm font-medium text-ink">Need a starting point? Tap one to fill the form:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button key={s.title} type="button" onClick={() => { setTitle(s.title); setBody(s.body); }} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-sunken">
                  {s.title}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <div className="space-y-3">
        {items?.map((item) => (
          <Card key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <div className="flex gap-1 text-sm">
                <Link href={`/admin/send?template=${item.id}`} className="rounded-full px-3 py-1.5 font-medium text-accent hover:bg-sunken">
                  Use
                </Link>
                <button type="button" onClick={() => { setEditingId(item.id); setTitle(item.title); setBody(item.body); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-full px-3 py-1.5 text-body hover:bg-sunken">
                  Edit
                </button>
                <button type="button" onClick={() => remove(item)} className="rounded-full px-3 py-1.5 text-red-700 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-body">{item.body}</p>
            <p className="mt-2 text-xs text-muted">Example: {renderMessage(item.body, { name: "Wanjiru Kamau" })}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
