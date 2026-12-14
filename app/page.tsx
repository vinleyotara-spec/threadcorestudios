import { ClientLogos } from "@/components/home/ClientLogos";
import { GetStarted } from "@/components/home/GetStarted";
import { HeroSlider } from "@/components/home/HeroSlider";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ServiceCards } from "@/components/home/ServiceCards";
import { Testimonials } from "@/components/home/Testimonials";
import { WorkShowcase } from "@/components/home/WorkShowcase";

/**
 * Homepage sections, in order:
 * 1 Banner, 2 Four service cards, 3 How to order (black band), 4 Our work,
 * 5 Our customers (logos + testimonials), 6 Contact form, then the sitemap footer.
 */
export default function HomePage() {
  return (
    <>
      <HeroSlider />
      <ServiceCards />
      <HowItWorks />
      <WorkShowcase />
      <ClientLogos />
      <Testimonials />
      <GetStarted />
    </>
  );
}
