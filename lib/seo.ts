import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

/** Share picture: a real work photo when the page has one, otherwise the logo card. */
function shareImage(image: string | undefined, alt: string) {
  return image?.startsWith("/images/work/")
    ? { url: image, alt }
    : { url: "/opengraph-image", width: 1200, height: 630, alt: `${siteConfig.name}: ${siteConfig.tagline}` };
}

/**
 * Description for a service page: the service text plus who and where, kept within the
 * roughly 160 characters search results show.
 */
export function serviceDescription(text: string) {
  const city = siteConfig.contact.addressParts.locality;
  const options = [
    `${text} From ${siteConfig.name} in ${city}. Request a quote online or on WhatsApp.`,
    `${text} From ${siteConfig.name} in ${city}. Request a quote.`,
    `${text} ${siteConfig.name}, ${city}.`,
  ];
  return options.find((o) => o.length <= 160) ?? text;
}

/**
 * Builds consistent per-page metadata (title, description, canonical, Open
 * Graph, Twitter). Next replaces nested objects such as `openGraph` rather than
 * merging them, so every page must supply the full set, which this does.
 * Pages without a photo share the logo card from app/opengraph-image.tsx.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description: string;
  path: string;
  /** A photo under /images/work/ to show when the page is shared. */
  image?: string;
}): Metadata {
  const fullTitle = `${title} | ${siteConfig.name}`;
  const images = [shareImage(image, title)];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: "en_US",
      url: path,
      title: fullTitle,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}
