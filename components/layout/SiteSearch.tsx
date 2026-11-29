"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { MessageCircle, Search, X } from "lucide-react";
import { listCategories, listServices } from "@/lib/services";
import { whatsappUrl } from "@/lib/whatsapp";
import { siteConfig } from "@/lib/config";

/** Lower-case letters and digits only, so "t shirt", "T-Shirt" and "tshirt" all match. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim();
const squash = (s: string) => norm(s).replace(/ /g, "");

const categories = listCategories();
const index = listServices().map((s) => {
  const category = categories.find((c) => c.slug === s.category)?.name ?? "";
  const name = squash(s.name);
  return { ...s, categoryName: category, name_: name, all: `${name} ${squash(category)} ${squash(s.description)}` };
});
const suggestions = ["Business cards", "Caps", "T-shirt", "Scrubs", "Banners", "Gifts"];

function search(query: string) {
  const terms = norm(query).split(" ").filter(Boolean).map((t) => (t.length > 3 ? t.replace(/s$/, "") : t));
  if (terms.length === 0) return [];
  return index
    .filter((s) => terms.every((t) => s.all.includes(t)))
    .sort((a, b) => Number(terms.some((t) => b.name_.includes(t))) - Number(terms.some((t) => a.name_.includes(t))))
    .slice(0, 8);
}

/** Header search: find any product or service by name, category or description. */
export function SiteSearch() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const results = search(query);

  const close = () => dialogRef.current?.close();
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (results[0]) {
      close();
      router.push(`/services/${results[0].slug}`);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Search products and services"
        aria-haspopup="dialog"
        className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-ink"
      >
        <Search aria-hidden="true" className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Search"
        onClick={(e) => e.target === dialogRef.current && close()}
        onClose={() => setQuery("")} // reopen with an empty box
        className="mx-auto mt-[8vh] w-[min(40rem,calc(100vw-2rem))] rounded-[22px] border border-line bg-surface p-0 text-body shadow-2xl backdrop:bg-ink/50"
      >
        <form onSubmit={onSubmit} role="search" className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
          <label htmlFor="site-search" className="sr-only">
            Search products and services
          </label>
          <input
            id="site-search"
            type="search"
            autoFocus
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              // Otherwise the first Escape only clears a search field and leaves the dialog open.
              if (e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
            placeholder="What would you like made?"
            className="w-full bg-transparent text-lg text-ink placeholder:text-muted/70 focus:outline-none"
          />
          <button type="button" onClick={close} aria-label="Close search" className="rounded-full p-2 hover:bg-sunken">
            <X aria-hidden="true" className="size-5" />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {query.trim() === "" ? (
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Try</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" onClick={() => setQuery(s)} className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:border-ink">
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : results.length > 0 ? (
            <ul aria-label="Search results">
              {results.map((r) => (
                <li key={r.slug}>
                  <Link href={`/services/${r.slug}`} onClick={close} className="flex items-center gap-4 rounded-2xl p-3 hover:bg-sunken">
                    <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl bg-sunken">
                      <Image src={r.image} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span>
                      <span className="block font-medium text-ink">{r.name}</span>
                      <span className="block text-sm text-muted">{r.categoryName}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div role="status" className="p-4">
              <p className="text-ink">No match for &ldquo;{query}&rdquo;.</p>
              <a
                href={whatsappUrl(`Hi ${siteConfig.name}, do you make: ${query}?`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 font-medium text-accent"
              >
                <MessageCircle aria-hidden="true" className="size-4" />
                Ask us on WhatsApp
              </a>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
