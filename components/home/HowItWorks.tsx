import { ButtonLink } from "@/components/shared/Button";
import { Container } from "@/components/shared/Container";
import { siteConfig } from "@/lib/config";
import { howItWorks } from "@/lib/content";

/** Black band: the five steps of an order, in columns. Used on the homepage and the Services page. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="bg-ink py-9 text-white sm:py-10">
      <Container>
        <h2 id="how-heading" className="font-display text-2xl">
          How to order
        </h2>
        <ol className="mt-6 grid gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
          {howItWorks.map((step, i) => (
            <li key={step.title} className="flex flex-col">
              <p className="border-b border-white/35 pb-1.5 text-right text-sm text-white/85">Step {i + 1}</p>
              <h3 className="border-b border-white/35 py-4 font-display text-lg leading-snug lg:min-h-[5.5rem] xl:min-h-0">{step.title}</h3>
              <p className="mt-4 leading-relaxed text-white/85">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex sm:justify-end">
          <ButtonLink href={siteConfig.quoteCta.href} variant="light" className="w-full sm:w-64">
            {siteConfig.quoteCta.label}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
