"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";
import { isWizardPathname } from "@/lib/routeUtils";
import { cn } from "@/lib/utils";

export interface FooterProps {
    theme?: "light" | "dark";
    onNavigate?: (page: string) => void;
    className?: string;
    currentYear: number;
}

type FooterLinkSection = {
    title: string;
    links: Array<{
        label: string;
        href: string;
        pageKey: string;
    }>;
};

export const FOOTER_LINK_SECTIONS: FooterLinkSection[] = [
    {
        title: "Company",
        links: [
            { label: "About Us", href: "/about", pageKey: "about" },
            { label: "Contact", href: "/contact", pageKey: "contact" },
            { label: "Sitemap", href: "/site-map", pageKey: "site-map" },
        ],
    },
    {
        title: "Support",
        links: [
            { label: "Help Center", href: "/faq", pageKey: "faq" },
            { label: "Safety Tips", href: "/safety-tips", pageKey: "safety-tips" },
            { label: "How It Works", href: "/how-it-works", pageKey: "how-it-works" },
        ],
    },
    {
        title: "Legal",
        links: [
            { label: "Terms of Service", href: "/terms", pageKey: "terms" },
            { label: "Privacy Policy", href: "/privacy", pageKey: "privacy" },
        ],
    },
];

export function useFooterLinks({ theme = "light", onNavigate, className, currentYear }: FooterProps) {

    const pathname = usePathname();
    const hasAnyBottomNav = getMobileChromePolicy(pathname).hasAnyBottomNav;

    // Hide footer on Post Ad wizard to prevent sticky CTA conflicts
    if (isWizardPathname(pathname)) return null;

    const isDark = theme === "dark";

    const renderLink = (label: string, href: string, pageKey: string, compact = false) => {
        const baseClassName = cn(
            compact
                ? "inline-flex items-center text-caption transition-colors leading-relaxed"
                : "inline-flex min-h-8 items-center text-left text-caption transition-colors md:min-h-0 leading-relaxed",
            isDark ? "hover:text-primary text-foreground-subtle" : "hover:text-primary text-foreground-tertiary"
        );

        if (onNavigate) {
            return (
                <button
                    onClick={() => onNavigate(pageKey)}
                    className={cn(baseClassName, compact && "text-left")}
                >
                    {label}
                </button>
            );
        }
        return (
            <Link
                href={href}
                prefetch={false}
                title={label}
                className={baseClassName}
            >
                {label}
            </Link>
        );
    };

    const renderBrandBlock = () => (
        <div className="text-left">
            <Link href="/" className="inline-block">
                <Image src="/icons/logo.png" alt="Esparex" width={495} height={112} unoptimized className="h-[calc(theme(spacing.6)+theme(spacing[0.5]))] w-auto" />
            </Link>
        </div>
    );

    return { className, currentYear, hasAnyBottomNav, isDark, renderLink, renderBrandBlock };
}
