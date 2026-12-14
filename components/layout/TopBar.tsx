import { Mail, MapPin, MessageCircle, Music2, Phone } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { emailHref, mapsHref, phoneHref, siteConfig } from "@/lib/config";
import { whatsappMessages, whatsappUrl } from "@/lib/whatsapp";

/** Slim black strip above the header: opening hours on the left, ways to reach the studio on the right. */
export function TopBar() {
  const { contact, social } = siteConfig;
  const external = { target: "_blank", rel: "noopener noreferrer" };
  const icon =
    "inline-flex size-9 items-center justify-center hover:bg-white/15 focus-visible:outline-white focus-visible:-outline-offset-2";
  return (
    <div className="bg-ink text-sm text-white">
      <Container className="flex h-9 items-center justify-between gap-4">
        <p className="hidden md:block">Open {contact.hours}</p>
        <div className="-mx-2 flex flex-1 items-center justify-between md:flex-none md:justify-end">
          <a
            href={phoneHref}
            className="inline-flex h-9 items-center gap-2 px-2 hover:bg-white/15 focus-visible:outline-white focus-visible:-outline-offset-2"
          >
            <Phone aria-hidden="true" className="size-4" />
            {contact.phone}
          </a>
          <span className="flex">
            <a href={whatsappUrl(whatsappMessages.general())} {...external} aria-label="WhatsApp (opens in a new tab)" className={icon}>
              <MessageCircle aria-hidden="true" className="size-4" />
            </a>
            <a href={emailHref} aria-label={`Email ${contact.email}`} className={icon}>
              <Mail aria-hidden="true" className="size-4" />
            </a>
            <a href={mapsHref} {...external} aria-label="Find us on the map (opens in a new tab)" className={icon}>
              <MapPin aria-hidden="true" className="size-4" />
            </a>
            {social.map((s) => (
              <a key={s.platform} href={s.href} {...external} aria-label={`${s.label} (opens in a new tab)`} className={icon}>
                <Music2 aria-hidden="true" className="size-4" />
              </a>
            ))}
          </span>
        </div>
      </Container>
    </div>
  );
}
