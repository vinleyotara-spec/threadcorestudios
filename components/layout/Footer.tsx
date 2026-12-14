import Link from "next/link";
import { cacheLife } from "next/cache";
import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";
import { emailHref, mapsHref, phoneHref, siteConfig } from "@/lib/config";
import { whatsappMessages, whatsappUrl } from "@/lib/whatsapp";
import type { NavItem } from "@/types";

/** The current year, cached so the footer can be prerendered (Cache Components forbids a bare `new Date()`). */
async function getYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

type FooterLink = { label: string; href: string; external?: boolean };

/** Sitemap columns, built from the header menu in lib/config.ts so the two never drift apart. */
function columns(): Array<{ title: string; links: FooterLink[] }> {
  const nav: readonly NavItem[] = siteConfig.nav;
  const { contact, social } = siteConfig;
  return [
    { title: "Company", links: nav.filter((i) => !i.children).map(({ label, href }) => ({ label, href })) },
    ...nav.flatMap((i) =>
      i.children ? [{ title: i.label, links: i.children.map(({ label, href }) => ({ label, href })) }] : [],
    ),
    {
      title: "Ordering",
      links: [
        { label: siteConfig.quoteCta.label, href: siteConfig.quoteCta.href },
        { label: "Questions and answers", href: "/faq" },
        { label: "Uniform size sheet", href: "/downloads/threadcore-uniform-size-sheet.csv", external: true },
      ],
    },
    {
      title: "Contact us",
      links: [
        { label: contact.phone, href: phoneHref, external: true },
        { label: "WhatsApp", href: whatsappUrl(whatsappMessages.general()), external: true },
        { label: "Email us", href: emailHref, external: true },
        { label: "Find us on the map", href: mapsHref, external: true },
        ...social.map((s) => ({ label: s.label, href: s.href, external: true })),
      ],
    },
  ];
}

const linkClass = "inline-block py-1.5 text-link hover:underline";

export async function Footer() {
  const year = await getYear();
  const { contact } = siteConfig;
  return (
    <footer className="mt-auto border-t border-line bg-sunken text-sm">
      <Container className="grid gap-10 pb-24 pt-9 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <div>
          <Logo />
          <address className="mt-5 max-w-xs not-italic leading-relaxed">{contact.address}</address>
          {contact.hours && <p className="mt-3 leading-relaxed">{contact.hours}</p>}
          <p className="mt-5 leading-relaxed">
            &copy; {year} {siteConfig.name}.
            <br />
            All rights reserved.
          </p>
        </div>
        <nav aria-label="Site map" className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 xl:grid-cols-5">
          {columns().map((col) => (
            <div key={col.title}>
              <h2 className="font-semibold text-ink">{col.title}</h2>
              <ul className="mt-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a
                        href={l.href}
                        {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className={linkClass}
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className={linkClass}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Container>
    </footer>
  );
}
