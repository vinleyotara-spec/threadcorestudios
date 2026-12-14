import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";

/** Title block at the top of every inner page: breadcrumb, then the page's <h1>. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  /** Short page name, shown as the last step of the breadcrumb. */
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-line bg-sunken">
      <Container className="py-8 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm">
          <ol className="flex gap-2">
            <li>
              <Link href="/" className="text-link hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{eyebrow}</li>
          </ol>
        </nav>
        <SectionHeading as="h1" title={title} description={description} className="max-w-3xl" />
        {children && <div className="mt-6">{children}</div>}
      </Container>
    </header>
  );
}
