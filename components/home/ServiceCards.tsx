import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/shared/Button";
import { Container } from "@/components/shared/Container";
import { getCategories } from "@/lib/services";

const MAIN = 4;

/** The first four categories as cards; the rest are linked underneath. All from lib/services.ts. */
export async function ServiceCards() {
  const categories = await getCategories();
  const rest = categories.slice(MAIN);
  return (
    <section aria-labelledby="services-heading" className="bg-surface pb-10 pt-8 sm:pb-12">
      <Container>
        <h2 id="services-heading" className="sr-only">
          Products and services
        </h2>
        <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, MAIN).map((c) => (
            <li key={c.slug} className="flex flex-col">
              <div className="relative aspect-[16/10] overflow-hidden bg-sunken">
                <Image
                  src={c.image}
                  alt=""
                  fill
                  quality={90}
                  sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <h3 className="mt-5 font-display text-xl text-ink">{c.name}</h3>
              <p className="mb-5 mt-2 flex-1 leading-relaxed">{c.description}</p>
              <ButtonLink href={`/services#${c.slug}`} className="w-full">
                Learn more<span className="sr-only"> about {c.name}</span>
              </ButtonLink>
            </li>
          ))}
        </ul>
        {rest.length > 0 && (
          <p className="mt-9 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5">
            <span>We also make:</span>
            {rest.map((c) => (
              <Link key={c.slug} href={`/services#${c.slug}`} className="font-medium text-link hover:underline">
                {c.name}
              </Link>
            ))}
          </p>
        )}
      </Container>
    </section>
  );
}
