"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminFetch } from "@/components/admin/api";
import { Card, Notice, inputCls, labelCls } from "@/components/admin/ui";
import { buttonStyles } from "@/components/shared/Button";
import { chatLink, formatPhone } from "@/lib/phone";
import { displayName } from "@/lib/personalise";

export interface Client {
  id: string;
  name: string;
  preferred_name: string | null;
  phone: string;
  tags: string[];
  notes: string | null;
  opted_out: boolean;
}

interface ImportSummary {
  added: number;
  alreadyInList: number;
  updated: number;
  duplicatesInFile: number;
  skippedCount: number;
  skipped: Array<{ row: number; reason: string; value: string }>;
}

const SHOW_STEP = 100;

export function ClientsManager() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [shown, setShown] = useState(SHOW_STEP);

  const load = useCallback(async () => {
    const res = await adminFetch<{ clients: Client[] }>("/api/admin/clients");
    if (res.ok) {
      setClients(res.data.clients);
      setError("");
    } else {
      setError(res.message);
    }
  }, []);

  useEffect(() => {
    // Initial load; load() only sets state after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const allTags = useMemo(
    () => [...new Set((clients ?? []).flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b)),
    [clients],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return (clients ?? []).filter((c) => {
      if (tagFilter && !c.tags.includes(tagFilter)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.preferred_name ?? "").toLowerCase().includes(q) ||
        (digits.length >= 3 && c.phone.includes(digits))
      );
    });
  }, [clients, query, tagFilter]);

  const activeCount = (clients ?? []).filter((c) => !c.opted_out).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Clients</h1>
          <p className="mt-1 text-sm text-muted">
            {clients ? `${clients.length} saved, ${activeCount} you can message.` : "Loading…"} Clients who opted out are
            never messaged.
          </p>
        </div>
        {clients && clients.length > 0 ? (
          // A file download from an API route, so a plain link (not client-side navigation) is correct.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/api/admin/clients/export" download className={buttonStyles("outline", "md")}>
            Export to CSV
          </a>
        ) : null}
      </div>

      {error ? <Notice kind="error">{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <AddClient
          onAdded={(msg) => {
            setNotice(msg);
            void load();
          }}
        />
        <ImportCsv
          onDone={(msg) => {
            setNotice(msg);
            void load();
          }}
        />
      </div>

      <Card title="Your clients">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="search"
            aria-label="Search clients"
            placeholder="Search by name or number"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(SHOW_STEP);
            }}
            className={`${inputCls} max-w-xs`}
          />
          {allTags.length > 0 ? (
            <select
              aria-label="Filter by group"
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setShown(SHOW_STEP);
              }}
              className={`${inputCls} max-w-[12rem]`}
            >
              <option value="">All groups</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {clients && clients.length === 0 ? (
          <p className="text-sm text-muted">No clients yet. Add one above, or import your contacts from a CSV file.</p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {filtered.slice(0, shown).map((client) => (
                <ClientRow
                  key={client.id}
                  client={client}
                  onChanged={() => void load()}
                  onError={setError}
                />
              ))}
            </ul>
            {filtered.length === 0 && clients ? <p className="text-sm text-muted">Nobody matches that search.</p> : null}
            {filtered.length > shown ? (
              <button
                type="button"
                onClick={() => setShown((n) => n + SHOW_STEP)}
                className={buttonStyles("outline", "md", "mt-4")}
              >
                Show more ({filtered.length - shown} left)
              </button>
            ) : null}
          </>
        )}
      </Card>
    </div>
  );
}

function AddClient({ onAdded }: { onAdded: (message: string) => void }) {
  const [name, setName] = useState("");
  const [preferred, setPreferred] = useState("");
  const [phone, setPhone] = useState("");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await adminFetch("/api/admin/clients", {
      json: { name, preferred_name: preferred, phone, tags },
    });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    onAdded(`Added ${name || phone}.`);
    setName("");
    setPreferred("");
    setPhone("");
    setTags("");
  }

  return (
    <Card title="Add a client">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="add-name" className={labelCls}>
            Name as saved
          </label>
          <input id="add-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Wanjiru Kamau" />
        </div>
        <div>
          <label htmlFor="add-preferred" className={labelCls}>
            Call them (optional)
          </label>
          <input
            id="add-preferred"
            value={preferred}
            onChange={(e) => setPreferred(e.target.value)}
            className={inputCls}
            placeholder="Wanjiru"
          />
        </div>
        <div>
          <label htmlFor="add-phone" className={labelCls}>
            Phone number
          </label>
          <input
            id="add-phone"
            required
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputCls}
            placeholder="0712 345 678"
          />
        </div>
        <div>
          <label htmlFor="add-tags" className={labelCls}>
            Groups (optional, comma separated)
          </label>
          <input id="add-tags" value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls} placeholder="Schools, Corporate" />
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <button type="submit" disabled={busy || !phone.trim()} className={buttonStyles("dark", "md")}>
          {busy ? "Saving…" : "Add client"}
        </button>
      </form>
    </Card>
  );
}

function ImportCsv({ onDone }: { onDone: (message: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [tag, setTag] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose a CSV file first.");
    if (file.size > 2 * 1024 * 1024) return setError("That file is over 2 MB. Split it into smaller files.");
    setBusy(true);
    setError("");
    setSummary(null);
    const csv = await file.text();
    const res = await adminFetch<ImportSummary>("/api/admin/clients/import", { json: { csv, tag } });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setSummary(res.data);
    onDone(`Import finished: ${res.data.added} new client${res.data.added === 1 ? "" : "s"} added.`);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <Card title="Import from a CSV file">
      <p className="mb-3 text-sm text-muted">
        In Google Contacts choose <strong>Export → Google CSV</strong>. Excel files work too if you save them as CSV. The
        file needs a phone column; names stay exactly as saved.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="csv-file" className={labelCls}>
            CSV file
          </label>
          <input
            id="csv-file"
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="block w-full text-sm text-body file:mr-3 file:rounded-full file:border-0 file:bg-sunken file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink"
          />
        </div>
        <div>
          <label htmlFor="csv-tag" className={labelCls}>
            Put everyone in this group (optional)
          </label>
          <input id="csv-tag" value={tag} onChange={(e) => setTag(e.target.value)} className={inputCls} placeholder="Schools" />
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <button type="submit" disabled={busy} className={buttonStyles("dark", "md")}>
          {busy ? "Importing…" : "Import contacts"}
        </button>
      </form>

      {summary ? (
        <div className="mt-4 space-y-2 text-sm text-body">
          <p>
            <strong>{summary.added}</strong> added · <strong>{summary.alreadyInList}</strong> already in your list
            {summary.duplicatesInFile ? ` · ${summary.duplicatesInFile} repeated in the file` : ""}
            {summary.skippedCount ? ` · ${summary.skippedCount} skipped` : ""}
          </p>
          {summary.skipped.length > 0 ? (
            <details>
              <summary className="cursor-pointer text-accent">See skipped rows</summary>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {summary.skipped.map((s) => (
                  <li key={s.row}>
                    Row {s.row}: {s.value || "(blank)"} — {s.reason}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

function ClientRow({
  client,
  onChanged,
  onError,
}: {
  client: Client;
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(client.name);
  const [preferred, setPreferred] = useState(client.preferred_name ?? "");
  const [phone, setPhone] = useState(client.phone);
  const [tags, setTags] = useState(client.tags.join(", "));
  const [notes, setNotes] = useState(client.notes ?? "");
  const [busy, setBusy] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    const res = await adminFetch(`/api/admin/clients/${client.id}`, { method: "PATCH", json: body });
    setBusy(false);
    if (!res.ok) {
      onError(res.message);
      return false;
    }
    onError("");
    onChanged();
    return true;
  }

  async function save() {
    if (await patch({ name, preferred_name: preferred, phone, tags, notes })) setEditing(false);
  }

  async function remove() {
    if (!window.confirm(`Delete ${client.name || formatPhone(client.phone)} from your list? This can't be undone.`)) return;
    setBusy(true);
    const res = await adminFetch(`/api/admin/clients/${client.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return onError(res.message);
    onChanged();
  }

  if (editing) {
    return (
      <li className="grid gap-2 py-3 sm:grid-cols-2">
        <input aria-label="Name as saved" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Name as saved" />
        <input aria-label="Call them" value={preferred} onChange={(e) => setPreferred(e.target.value)} className={inputCls} placeholder="Call them (optional)" />
        <input aria-label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="Phone" />
        <input aria-label="Groups" value={tags} onChange={(e) => setTags(e.target.value)} className={inputCls} placeholder="Groups, comma separated" />
        <textarea
          aria-label="Notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          className={`${inputCls} sm:col-span-2`}
          placeholder="Notes (sizes, last order, school name…)"
        />
        <div className="flex gap-2 sm:col-span-2">
          <button type="button" disabled={busy} onClick={save} className={buttonStyles("dark", "md")}>
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className={buttonStyles("outline", "md")}>
            Cancel
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">
          {client.name || <span className="text-muted">(no name)</span>}
          {client.preferred_name ? <span className="font-normal text-muted"> · called “{client.preferred_name}”</span> : null}
        </p>
        <p className="text-sm text-muted">
          {formatPhone(client.phone)}
          {client.tags.length > 0 ? ` · ${client.tags.join(", ")}` : ""}
        </p>
        {client.notes ? <p className="mt-0.5 text-xs text-muted">{client.notes}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {client.opted_out ? (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">Opted out</span>
        ) : (
          <a
            href={chatLink(client.phone, `Hi ${(displayName(client) || "there").split(" ")[0]}, `)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-green-600 px-3 py-1.5 font-medium text-white hover:bg-green-700"
          >
            WhatsApp
          </a>
        )}
        <button type="button" disabled={busy} onClick={() => setEditing(true)} className="rounded-full px-3 py-1.5 text-body hover:bg-sunken">
          Edit
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ opted_out: !client.opted_out })}
          className="rounded-full px-3 py-1.5 text-body hover:bg-sunken"
        >
          {client.opted_out ? "Allow messages" : "Opt out"}
        </button>
        <button type="button" disabled={busy} onClick={remove} className="rounded-full px-3 py-1.5 text-red-700 hover:bg-red-50">
          Delete
        </button>
      </div>
    </li>
  );
}
