import { mapsHref, siteConfig } from "@/lib/config";
import { listCategories } from "@/lib/services";
import type { Service, ServiceCategory } from "@/types";

/**
 * Schema.org data that tells search engines who the business is and what each page offers.
 * Only facts shown on the site belong here: no ratings, prices or reviews unless they are real.
 */

const base = siteConfig.url.replace(/\/$/, "");
export const absoluteUrl = (path: string) => `${base}${path === "/" ? "" : path}`;

const businessId = `${base}/#business`;
const city = { "@type": "City", name: siteConfig.contact.addressParts.locality };

/** The business and the website, included on every page. */
export function siteSchema() {
  const { contact } = siteConfig;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": businessId,
        name: siteConfig.name,
        slogan: siteConfig.tagline,
        description: siteConfig.seo.description,
        url: base,
        logo: absoluteUrl("/brand/threadcore-profile.png"),
        image: [
          absoluteUrl("/images/work/elephant-hoodie-green.jpg"),
          absoluteUrl("/images/work/cap-embroidery-production.jpg"),
        ],
        foundingDate: siteConfig.established.iso,
        sameAs: siteConfig.social.map((s) => s.href),
        telephone: contact.phone.replace(/\s/g, ""),
        address: {
          "@type": "PostalAddress",
          streetAddress: contact.addressParts.street,
          addressLocality: contact.addressParts.locality,
          addressCountry: contact.addressParts.country,
        },
        hasMap: mapsHref,
        areaServed: city,
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: contact.openingHours.days,
          opens: contact.openingHours.opens,
          closes: contact.openingHours.closes,
        },
        makesOffer: listCategories().map((c) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: c.name, url: absoluteUrl(`/services#${c.slug}`) },
        })),
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        name: siteConfig.name,
        url: base,
        publisher: { "@id": businessId },
      },
    ],
  };
}

/** One service page: the service itself plus its breadcrumb trail. */
export function serviceSchema(service: Service, category: ServiceCategory | null) {
  const url = absoluteUrl(`/services/${service.slug}`);
  const crumbs = [
    { name: "Services", item: absoluteUrl("/services") },
    ...(category ? [{ name: category.name, item: absoluteUrl(`/services#${category.slug}`) }] : []),
    { name: service.name, item: url },
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: service.name,
        description: service.description,
        serviceType: category?.name,
        url,
        // Only real photos of the studio's work are offered to search engines.
        image: service.image.startsWith("/images/work/") ? absoluteUrl(service.image) : undefined,
        provider: { "@id": businessId },
        areaServed: city,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };
}
