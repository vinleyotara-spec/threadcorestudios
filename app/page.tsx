import { CategoryGrid } from "@/components/home/CategoryGrid";
import { ClientLogos } from "@/components/home/ClientLogos";
import { GetStarted } from "@/components/home/GetStarted";
import { Hero } from "@/components/home/Hero";
import { SolutionsSection } from "@/components/home/SolutionsSection";
import { Testimonials } from "@/components/home/Testimonials";
import { ValueSection } from "@/components/home/ValueSection";
import { WorkShowcase } from "@/components/home/WorkShowcase";
import { YouMightAlsoLike } from "@/components/home/YouMightAlsoLike";

/**
 * Homepage sections, in order:
 * 1 Hero, 2 Explore all categories, 3 The value of our solutions, 4 Our solutions,
 * 5 Made by Threadcore (work photos), 6 Our customers (logos + testimonials),
 * 7 Get started today!, 8 You might also like, then the footer.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryGrid />
      <ValueSection />
      <SolutionsSection />
      <WorkShowcase />
      <ClientLogos />
      <Testimonials />
      <GetStarted />
      <YouMightAlsoLike />
    </>
  );
}
