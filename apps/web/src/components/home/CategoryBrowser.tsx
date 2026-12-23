"use client";

import { getCategoryVisual } from "@/config/categoryVisuals";
import type { CategoryVisual } from "@/config/categoryVisuals";
import Link from "next/link";
import type { Category } from "@/lib/api/user/categories";
import { buildCategoryBrowseRoute } from "@/lib/publicBrowseRoutes";
import { cn } from "@/lib/utils";

interface CategoryBrowserProps {
    categories: Category[];
}

export function CategoryBrowser({ categories }: CategoryBrowserProps) {
    const displayCategories = categories.length > 0 ? categories.slice(0, 10) : [];

    if (displayCategories.length === 0) return null;

    return (
        <section
            role="region"
            aria-label="Categories"
            aria-labelledby="browse-categories"
            className="pt-1 pb-0 md:pt-5 md:pb-2 relative"
        >
            <div className="mx-auto max-w-7xl px-3 md:px-6 lg:px-8">
                <div className="sr-only md:not-sr-only md:mb-3">
                    <h2 id="browse-categories" className="text-body sm:text-body-lg md:text-h4 font-bold text-foreground tracking-tight">
                        Categories
                    </h2>
                </div>

                <div className="flex items-start gap-1 overflow-x-auto snap-x scrollbar-hide p-1 sm:flex-wrap sm:gap-3">
                    {displayCategories.map((cat) => {
                        const slug = cat.slug?.toLowerCase();

                        const config: CategoryVisual = getCategoryVisual(slug || cat.name || "");

                        const Icon = config.icon;

                        return (
                            <Link
                                key={cat.id}
                                href={buildCategoryBrowseRoute(cat)}
                                aria-label={`Browse ${cat.name}`}
                                className="
                                    group flex flex-col items-center justify-center gap-1.5
                                    py-1 md:py-2 px-0 sm:px-1.5 rounded-xl hover:bg-muted/80
                                    transition-colors focus-visible:ring-2 focus-visible:ring-ring
                                    min-w-16 max-w-24 w-max sm:w-24 shrink-0 snap-start cursor-pointer
                                "
                            >
                                <div
                                    className={cn(
                                        "flex size-9 md:size-10 items-center justify-center rounded-xl border border-border/60",
                                        config.bg || "bg-muted/40"
                                    )}
                                >
                                    <Icon
                                        className={cn(
                                            "size-5",
                                            config.color || "text-foreground-subtle"
                                        )}
                                        aria-hidden="true"
                                        focusable="false"
                                    />
                                </div>
                                <span className="w-full break-words text-caption font-semibold text-foreground text-center group-hover:text-primary transition-colors">
                                    {cat.name}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
