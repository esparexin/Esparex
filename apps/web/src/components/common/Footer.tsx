"use client";
import { cn } from "@/lib/utils";
import { type FooterProps, useFooterLinks, FOOTER_LINK_SECTIONS } from './UseFooterLinks';

export function Footer(props: FooterProps) {
    const footerLinksState = useFooterLinks(props);
    if (!footerLinksState) return null;
    const { className, currentYear, hasAnyBottomNav, isDark, renderLink, renderBrandBlock } = footerLinksState;

    return (
        <footer
            className={cn(
                "mt-auto w-full border-t border-border",
                hasAnyBottomNav
                    ? "pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:py-6"
                    : "py-4 md:py-6",
                isDark ? "bg-card text-foreground-subtle" : "bg-muted/30 text-foreground-tertiary",
                className
            )}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-3 md:flex-row md:gap-6">
                    <div className="hidden md:block md:w-1/4">{renderBrandBlock()}</div>
                    <nav aria-label="Footer" className="grid grid-cols-3 gap-2 md:flex-1 md:gap-6">
                        {FOOTER_LINK_SECTIONS.map((section) => (
                            <div key={section.title}>
                                <p className="sr-only md:not-sr-only md:mb-3 md:text-caption md:font-semibold">{section.title}</p>
                                <ul className="md:space-y-1.5">
                                    {section.links.map((link) => (
                                        <li key={link.href}>
                                            {renderLink(link.label, link.href, link.pageKey)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </nav>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">
                    © {currentYear} Esparex
                </p>
            </div>
        </footer>
    );
}
