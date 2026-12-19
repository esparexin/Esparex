import Link from "next/link";
import { ChevronRight, cn } from "@esparex/ui";

interface BreadcrumbsProps {
  items: { label: string; href?: string }[];
  className?: string;
  /** The detail heading already displays the full title on small screens. */
  compactCurrent?: boolean;
}

export function Breadcrumbs({ items, className, compactCurrent }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0 text-caption md:text-small", className)}>
      <ol className="flex min-h-11 items-center gap-1 md:gap-2">
        {items.map(({ label, href }, index) => {
          const current = index === items.length - 1;
          return (
            <li
              key={index}
              className={cn(
                "flex min-w-0 items-center gap-1 md:gap-2 text-foreground-secondary",
                index === 0 && "shrink-0",
                current && "font-medium text-foreground",
                current && compactCurrent && "sr-only md:not-sr-only md:flex"
              )}
            >
              {index > 0 && <ChevronRight aria-hidden="true" className="size-3 shrink-0" />}
              {href ? (
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className="inline-flex h-11 min-w-11 items-center rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="truncate">{label}</span>
                </Link>
              ) : (
                <span className="truncate" aria-current={current ? "page" : undefined}>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
