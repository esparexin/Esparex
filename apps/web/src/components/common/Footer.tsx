"use client";
/* ui-guard-ignore: parallel-responsive-dom [Single-instance shell footer with responsive link wrap / 4-column layout] */
import { Badge } from "@esparex/ui";
import { CheckCircle } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { type FooterProps, useFooterLinks, FOOTER_LINK_SECTIONS } from './UseFooterLinks';

export function Footer(props: FooterProps) {
    const footerLinksState = useFooterLinks(props);
    if (!footerLinksState) return null;
    const { className, currentYear, hasAnyBottomNav, isDark, renderLink, renderBrandBlock } = footerLinksState;

    return (
        <footer
            className={cn(
                "mt-auto w-full border-t",
                hasAnyBottomNav
                    ? "pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:py-6"
                    : "py-4 md:py-6",
                isDark ? "bg-card border-border text-foreground-subtle" : "bg-muted/30 border-border text-foreground-tertiary",
                className
            )}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Mobile Single-Line Footer Links */}
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-caption text-foreground-tertiary md:hidden mb-3">
                    {FOOTER_LINK_SECTIONS.flatMap((section) => section.links).map((link, idx, arr) => (
                        <div key={link.label} className="inline-flex items-center gap-2.5">
                            {renderLink(link.label, link.href, link.pageKey, true)}
                            {idx < arr.length - 1 && <span className="text-border select-none">•</span>}
                        </div>
                    ))}
                </div>

                {/* Main Desktop Footer Content Grid */}
                <div className="hidden md:grid md:grid-cols-4 gap-6 mb-6">
                    {/* Brand Block */}
                    <div className="col-span-1 space-y-4 text-left">
                        {renderBrandBlock()}
                    </div>

                    {/* Link Sections */}
                    {FOOTER_LINK_SECTIONS.map((section) => (
                        <div
                            key={section.title}
                            className="col-span-1 text-left"
                        >
                            <p className={cn("mb-3 font-bold uppercase tracking-wider text-caption", isDark ? "text-foreground-subtle" : "text-foreground")}>
                                {section.title}
                            </p>
                            <ul className="space-y-1.5">
                                {section.links.map((link) => (
                                    <li key={link.label} className="leading-snug">
                                        {renderLink(link.label, link.href, link.pageKey, true)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom Bar */}
                <div className={cn("flex flex-col items-start justify-between gap-2.5 pt-3 md:flex-row md:items-center md:gap-4 md:pt-4 border-t border-border")}>
                    <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-4">
                        <Badge className={cn(
                            "border px-2.5 py-0.5 text-tiny md:text-caption",
                            isDark ? "bg-muted text-primary border-border" : "bg-primary/10 text-link-dark border-primary/20"
                        )}>
                            <CheckCircle className="h-3 w-3 mr-1.5" />
                            Verified Safe Marketplace
                        </Badge>
                        <span className="text-tiny md:text-caption font-normal text-muted-foreground">
                            © {currentYear} Esparex. Built for the future of tech repair.
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
