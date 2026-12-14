import { ButtonLink } from "@/components/shared/Button";
import { Container } from "@/components/shared/Container";
import { WhatsAppLink } from "@/components/shared/WhatsAppLink";
import { siteConfig } from "@/lib/config";
import { whatsappMessages } from "@/lib/whatsapp";

/** Closing band on inner pages: a question on the left, the two ways to act on the right. */
export function CTASection({
  title = "Ready to place an order?",
  text = "Tell us what you have in mind and we will come back with a quotation. No account needed.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="border-t border-line bg-surface">
      <Container className="flex flex-col gap-7 py-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl leading-tight text-ink sm:text-[1.75rem]">{title}</h2>
          <p className="mt-2 leading-relaxed sm:text-lg">{text}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={siteConfig.quoteCta.href} size="lg">
            {siteConfig.quoteCta.label}
          </ButtonLink>
          <WhatsAppLink message={whatsappMessages.quote()} size="lg" />
        </div>
      </Container>
    </section>
  );
}
