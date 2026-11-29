import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { getCategories } from "@/lib/services";

/** "Explore all categories": one picture tile per category, straight from lib/services.ts. */
export async function CategoryGrid() {
  const categories = await getCategories();
  return (
    <section aria-labelledby="categories-heading" className="py-16 sm:py-20">
      <Container>
        <div className="reveal">
          <SectionHeading title="Explore all *categories*" headingId="categories-heading" />
        </div>
        <ul className="mt-9 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug} className="reveal">
              <Link href={`/services#${c.slug}`} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-brand bg-sunken">
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    quality={90}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                </span>
                <span className="mt-3 flex items-center justify-between gap-2 font-display text-xl leading-tight tracking-tight text-ink group-hover:text-accent">
                  {c.name}
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </span>
              </Link>
            </li>
          ))}
          <li className="reveal">
            <Link
              href="/quote"
              className="flex aspect-[4/3] flex-col justify-between rounded-brand bg-ink p-5 text-white transition-colors hover:bg-[#123377]"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Something else?</span>
              <span className="font-display text-xl leading-tight tracking-tight sm:text-2xl">
                Request a quote
                <ArrowRight aria-hidden="true" className="ml-2 inline size-5 text-orange" />
              </span>
            </Link>
          </li>
        </ul>
      </Container>
    </section>
  );
}
