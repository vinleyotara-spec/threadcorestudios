/**
 * EDITABLE PAGE COPY
 * ------------------
 * Text blocks used by the homepage and About page. Everything here is
 * PLACEHOLDER copy written to be generic and honest: it makes no claims about
 * company history, awards, clients or statistics. Edit it freely.
 */

import { siteConfig } from "@/lib/config";

/** Homepage banner slides. The first title is the page's main heading (h1). Photos are real jobs by the studio. */
export const slides = [
  {
    title: "Embroidery and printing in Nairobi",
    text: "Caps, hoodies, uniforms and towels, stitched and printed by one studio on Latema Road.",
    cta: "Request a quote",
    href: "/quote",
    image: "/images/work/elephant-hoodie-green.jpg",
    alt: "Elephant and \"Hakuna Matata\" lettering embroidered on a green hoodie",
    position: "center 70%",
  },
  {
    title: "Uniforms made to order",
    text: "For corporate, healthcare, security, safari, sports, industrial and religious teams, with a size sheet to keep big orders simple.",
    cta: "See uniforms",
    href: "/services#apparel-manufacturing",
    image: "/images/work/corporate-shirt-royal-blue.jpg",
    alt: "White corporate shirt with royal blue collar, placket and cuffs, and a chest logo",
    position: "center 22%",
  },
  {
    title: "Corporate gifts that carry your name",
    text: "Notebooks, pens, bottles and gift sets, branded for clients, staff and special occasions.",
    cta: "See corporate gifts",
    href: "/services#corporate-gifts",
    image: "/images/work/corporate-notebooks-pens.jpg",
    alt: "A stack of blue and cork branded notebooks with matching pens",
    position: "center",
  },
  {
    title: "Your brand, on everything you hand out",
    text: "Branded merchandise, apparel, roll-up banners and billboards with one consistent look.",
    cta: "See branding",
    href: "/services#apparel-branding",
    image: "/images/work/hero-branding.jpg",
    alt: "White tumblers printed with a Liquor Square logo",
    position: "center 60%",
  },
] as const;

export const howItWorks = [
  {
    title: "Share your idea",
    text: "Tell us what you want to make. A sketch, a logo or a reference photo is plenty.",
  },
  {
    title: "Request a quotation",
    text: "Send the details through the quote form or WhatsApp. We will come back with a quotation.",
  },
  {
    title: "Approve your design",
    text: "Review the artwork and details, and confirm when you are happy.",
  },
  {
    title: "Production begins",
    text: "Once approved, we get to work on your order.",
  },
  {
    title: "Receive your order",
    text: "Your finished order is delivered or ready for collection.",
  },
] as const;

export const about = {
  intro:
    "Threadcore Studios is a creative embroidery, printing, branding and uniforms studio. We help individuals and businesses turn ideas into printed and stitched products they are proud to put their name on.",
  story: [
    `We have been operating since ${siteConfig.established.label}. We started with printing and embroidery and now also make branded and made-to-order uniforms and apparel, and supply marketing branding such as roll-up banners and billboards, promotional products, corporate gifts, packaging, labels and signage.`,
    "Every project starts with a conversation about what you want to achieve. From there we recommend the right materials and methods, and keep you informed until your order is in your hands.",
  ],
  mission:
    "To make professional-quality embroidery, printing, branding and uniforms accessible to individuals and businesses of every size.",
  vision:
    "To be the creative studio people think of first when they want to make their mark.",
  values: [
    {
      title: "Craft",
      text: "We take pride in finishing work properly.",
    },
    {
      title: "Clarity",
      text: "Straightforward quotations and honest advice, with no surprises.",
    },
    {
      title: "Creativity",
      text: "We look for ways to make your idea better, not only to reproduce it.",
    },
    {
      title: "Care",
      text: "Every order matters, whether it is one piece or a thousand.",
    },
  ],
  commitment:
    "We check the details of every order against your approved artwork before it is finished, and we will always tell you if something needs attention before production begins.",
};

/**
 * "How we work" principles on the About page. PLACEHOLDER copy: these read as
 * commitments, so edit each line to match what the business really does.
 */
export const workPrinciples = [
  {
    title: "Made around your brief",
    text: "Sizes, fits, fabrics and designs are tailored to what you need, not limited to a catalogue.",
  },
  {
    title: "Samples before the full run",
    text: "For larger orders we recommend approving a sample or size set first, so the full run fits and looks right.",
  },
  {
    title: "Materials matched to the job",
    text: "We help you choose fabrics and finishes that suit how the garment will be worn and washed.",
  },
  {
    title: "Honest timelines",
    text: "We agree a delivery date with you up front and tell you early if anything threatens it.",
  },
  {
    title: "Clear communication",
    text: "Updates at each stage, so you always know where your order is.",
  },
  {
    title: "Your designs stay yours",
    text: "Your artwork, logos and brand concepts are used only for your order, and not reused or shared without your permission.",
  },
] as const;

/** Brief-to-delivery steps for made-to-order uniforms and apparel (About page). */
export const manufacturingProcess = [
  { title: "Brief", text: "Tell us the garment, fabric, quantities and branding, online or by message." },
  { title: "Quote", text: "We send an itemised quotation with the production time." },
  { title: "Sample", text: "A sample or size set is made and approved before the full run." },
  { title: "Production", text: "Your order is cut, sewn and branded, with updates along the way." },
  { title: "Delivery", text: "Delivered or ready for collection, checked against your approved sample." },
] as const;
