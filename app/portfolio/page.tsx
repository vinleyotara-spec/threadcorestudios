import { PortfolioGallery } from "@/components/portfolio/PortfolioGallery";
import { Container } from "@/components/shared/Container";
import { CTASection } from "@/components/shared/CTASection";
import { PageHeader } from "@/components/shared/PageHeader";
import { getPortfolioCategories, getPortfolioProjects } from "@/lib/portfolio";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Embroidery & Branding Work",
  description:
    "See embroidery, printing, branded drinkware, apparel and gifts by Threadcore Studios in Nairobi, and request something similar.",
  path: "/portfolio",
  image: "/images/work/elephant-hoodie-green.jpg",
});

export default async function PortfolioPage() {
  const [projects, categories] = await Promise.all([getPortfolioProjects(), getPortfolioCategories()]);
  return (
    <>
      <PageHeader
        eyebrow="Our work"
        title="Projects we're *proud* of"
        description="Browse by category. See something you like? Request something similar and we will quote it for you."
      />
      <section className="py-10 sm:py-14">
        <Container>
          <h2 className="sr-only">Projects</h2>
          <PortfolioGallery projects={projects} categories={categories} />
          <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted">
            Every order is made to your own specification. Logos shown on products, and brand names such as Stanley,
            belong to their owners; Threadcore Studios is not affiliated with product manufacturers.
          </p>
        </Container>
      </section>
      <CTASection title="Have a project in *mind*?" />
    </>
  );
}
