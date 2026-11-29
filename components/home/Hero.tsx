import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/shared/Button";
import { Container } from "@/components/shared/Container";
import { hero } from "@/lib/content";
import { cn } from "@/lib/utils";

/** Hero imagery: photos of real embroidery jobs. The first tile spans the full width. */
const tiles = [
  {
    src: "/images/work/elephant-hoodie-green.jpg",
    label: "Embroidered hoodies",
    alt: 'Elephant and "Hakuna Matata" lettering embroidered on a green hoodie',
    className: "col-span-2",
  },
  {
    src: "/images/work/cap-embroidery-production.jpg",
    label: "Caps",
    alt: "Red caps being embroidered on multi-head embroidery machines",
    className: "",
  },
  {
    src: "/images/work/towel-logo-embroidery.jpg",
    label: "Towels",
    alt: "Glam House logo embroidered on a white towel",
    className: "",
  },
];

export function Hero() {
  const words = hero.headline.join(" ").split(" ");
  return (
    <section className="relative overflow-hidden">
      <Container className="grid items-center gap-12 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-24 lg:pt-20">
        <div>
          <p className="enter text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {hero.eyebrow}
          </p>
          <h1 className="enter enter-1 mt-5 font-display text-[3.1rem] leading-[1.02] tracking-tight text-ink sm:text-7xl lg:text-[5.25rem]">
            {words.map((word, i) => (
              <span key={i}>
                {word === hero.highlight ? (
                  <em className="italic text-accent">{word}</em>
                ) : (
                  word
                )}{" "}
              </span>
            ))}
          </h1>
          <p className="enter enter-2 mt-7 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            {hero.text}
          </p>

          <div className="enter enter-3 mt-9 flex flex-wrap gap-3">
            <ButtonLink href="#get-started" size="lg">
              Get started
              <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
            <ButtonLink href="/services#embroidery" size="lg" variant="outline">
              See our embroidery
            </ButtonLink>
          </div>
        </div>

        <div className="enter enter-2 grid grid-cols-2 gap-3 sm:gap-4">
          {tiles.map((tile, i) => (
            <div
              key={tile.src}
              className={cn("relative aspect-[4/3] overflow-hidden rounded-brand bg-sunken", tile.className)}
            >
              <Image
                src={tile.src}
                alt={tile.alt}
                fill
                preload={i === 0}
                quality={90}
                sizes={i === 0 ? "(min-width: 1024px) 45vw, 100vw" : "(min-width: 1024px) 23vw, 50vw"}
                className="object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink">
                {tile.label}
              </span>
            </div>
          ))}
        </div>
      </Container>

    </section>
  );
}
