"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ButtonLink } from "@/components/shared/Button";
import { slides } from "@/lib/content";
import { cn } from "@/lib/utils";

const INTERVAL = 7000;

/**
 * Homepage banner: photo on the left, navy panel cut on the diagonal with the message.
 * Moves by itself every 7 seconds. It waits while the pointer or keyboard focus is on it,
 * has a Pause button, and never moves by itself for people who ask for reduced motion.
 */
export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (paused || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setCurrent((c) => (c + 1) % slides.length), INTERVAL);
    return () => clearTimeout(timer);
  }, [current, paused, held]);

  const go = (step: number) => setCurrent((c) => (c + step + slides.length) % slides.length);
  const arrow =
    "absolute top-0 z-20 hidden h-full w-14 items-center justify-center text-white/80 transition-colors hover:text-white focus-visible:outline-white focus-visible:-outline-offset-4 md:flex";

  return (
    <section aria-roledescription="carousel" aria-label="What we do" className="bg-sunken sm:py-8">
      <div className="mx-auto max-w-[74rem] sm:px-8">
        <div
          className="relative overflow-hidden bg-ink"
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={(e) => setHeld(e.target.matches(":focus-visible"))}
          onBlur={() => setHeld(false)}
        >
          <div className="grid">
            {slides.map((slide, i) => {
              const active = i === current;
              const Title = i === 0 ? "h1" : "h2";
              return (
                <div
                  key={slide.title}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${slides.length}`}
                  inert={!active}
                  className={cn(
                    "col-start-1 row-start-1 grid grid-rows-[auto_1fr] transition-opacity duration-700 md:min-h-[25rem] md:grid-cols-[56%_44%] md:grid-rows-1",
                    active ? "opacity-100" : "opacity-0",
                  )}
                >
                  <div className="relative aspect-[16/10] md:aspect-auto">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-orange md:[clip-path:polygon(0_0,100%_0,80%_100%,0_100%)]"
                    />
                    <div className="absolute inset-x-0 bottom-1 top-0 md:bottom-0 md:right-2 md:[clip-path:polygon(0_0,100%_0,80%_100%,0_100%)]">
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        preload={i === 0}
                        quality={90}
                        sizes="(min-width: 1184px) 650px, (min-width: 768px) 56vw, 100vw"
                        className="object-cover"
                        style={{ objectPosition: slide.position }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col items-start justify-center bg-ink px-5 pb-16 pt-7 md:bg-transparent md:py-12 md:pl-2 md:pr-16">
                    <Title className="font-display text-[1.75rem] font-bold leading-tight text-white text-balance lg:text-4xl lg:leading-[1.2]">
                      {slide.title}
                    </Title>
                    <p className="mt-4 max-w-md leading-relaxed text-white/85 lg:text-lg">{slide.text}</p>
                    <ButtonLink href={slide.href} variant="light" className="mt-6">
                      {slide.cta}
                    </ButtonLink>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className={cn(arrow, "left-0 bg-gradient-to-r from-ink/70 to-transparent")}
          >
            <ChevronLeft aria-hidden="true" className="size-9" />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => go(1)} className={cn(arrow, "right-0")}>
            <ChevronRight aria-hidden="true" className="size-9" />
          </button>

          <div className="absolute bottom-2 left-3 z-20 flex items-center md:left-auto md:right-12">
            {slides.map((slide, i) => (
              <button
                key={slide.title}
                type="button"
                aria-label={`Show slide ${i + 1}: ${slide.title}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => setCurrent(i)}
                className="group inline-flex size-8 items-center justify-center focus-visible:outline-white"
              >
                <span
                  className={cn(
                    "size-2.5 rounded-full border border-white transition-colors",
                    i === current ? "bg-white" : "group-hover:bg-white/50",
                  )}
                />
              </button>
            ))}
            <button
              type="button"
              aria-label={paused ? "Play the banner" : "Pause the banner"}
              onClick={() => setPaused((p) => !p)}
              className="ml-1 inline-flex size-8 items-center justify-center text-white/80 hover:text-white focus-visible:outline-white motion-reduce:hidden"
            >
              {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
