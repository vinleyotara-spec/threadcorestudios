import { cn } from "@/lib/utils";

/** Consistent section title block. */
export function SectionHeading({
  title,
  description,
  as: Tag = "h2",
  headingId,
  className,
}: {
  title: string;
  description?: string;
  as?: "h1" | "h2";
  /** Optional id on the heading (for aria-labelledby on the section). */
  headingId?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Tag
        id={headingId}
        className={cn(
          "font-display leading-tight text-ink text-balance",
          Tag === "h1" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-[1.75rem]",
        )}
      >
        {title}
      </Tag>
      {description && <p className="mt-3 text-base leading-relaxed text-body sm:text-lg">{description}</p>}
    </div>
  );
}
