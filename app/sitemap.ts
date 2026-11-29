import type { MetadataRoute } from "next";
import { getPortfolioProjects } from "@/lib/portfolio";
import { listServices } from "@/lib/services";
import { absoluteUrl } from "@/lib/structured-data";

/** Pages for search engines, with the photos of real work on each so they can appear in image search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getPortfolioProjects();
  const photos = (paths: string[]) =>
    [...new Set(paths)].filter((p) => p.startsWith("/images/work/")).map(absoluteUrl);

  const pages = ["/", "/services", "/portfolio", "/customers", "/about", "/contact", "/quote", "/faq"];

  return [
    ...pages.map((path) => ({
      url: absoluteUrl(path),
      priority: path === "/" ? 1 : 0.8,
      images: path === "/portfolio" ? photos(projects.map((p) => p.image)) : undefined,
    })),
    ...listServices().map((s) => ({
      url: absoluteUrl(`/services/${s.slug}`),
      priority: 0.6,
      images: photos([s.image, ...projects.filter((p) => p.serviceSlug === s.slug).map((p) => p.image)]),
    })),
  ];
}
