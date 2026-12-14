import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/shared/Button";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { getPortfolioProjects } from "@/lib/portfolio";

/** Photos of real work on the homepage (embroidery first, then featured projects). Each links to a quote for something similar. */
export async function WorkShowcase() {
  const all = await getPortfolioProjects();
  const isEmbroidery = (category: string) => Number(category === "embroidery");
  const picks = [...all]
    .sort(
      (a, b) =>
        isEmbroidery(b.category) - isEmbroidery(a.category) || Number(b.featured) - Number(a.featured),
    )
    .slice(0, 8);
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="work-heading" className="bg-surface py-12 sm:py-16">
      <Container>
        <div className="reveal flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            title="Our work"
            description="See something you like? Ask for your own version."
            headingId="work-heading"
          />
          <ButtonLink href="/portfolio" variant="outline" className="self-start sm:self-auto">
            See all our work
          </ButtonLink>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {picks.map((p) => (
            <li key={p.id} className="reveal">
              <Link
                href={p.serviceSlug ? `/quote?service=${p.serviceSlug}` : "/quote"}
                className="group block"
              >
                <span className="relative block aspect-[4/3] overflow-hidden">
                  <Image
                    src={p.image}
                    alt={p.title}
                    fill
                    quality={90}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    className="object-cover"
                  />
                </span>
                <span className="block pt-3">
                  <span className="block font-medium leading-snug text-ink">{p.title}</span>
                  <span className="mt-1.5 inline-block text-sm text-link group-hover:underline">
                    Request similar
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
