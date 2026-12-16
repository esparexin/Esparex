import { InfoPage } from "@/components/common/InfoPage";
import Link from "next/link";
import { FaqSections } from "./FaqSections";
import type { Metadata } from "next";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";
import { marketplaceQuestions } from "./marketplaceQuestions";
import { supportQuestions } from "./supportQuestions";

export const metadata: Metadata = {
    title: "Help Center & FAQ",
    description: "Find instant answers to frequently asked questions about buying, selling, posting ads, verified business accounts, repair services, payments, and safety on Esparex.",
    alternates: { canonical: toCanonicalUrl('/faq') },
    openGraph: {
        title: "Help Center & FAQ | Esparex",
        description: "Find instant answers to frequently asked questions about buying, selling, posting ads, verified business accounts, repair services, payments, and safety on Esparex.",
        url: toCanonicalUrl('/faq'),
        images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    },
};

const FAQ_CATEGORIES = [...marketplaceQuestions, ...supportQuestions];

// Flatten all items for structured data
const ALL_FAQS = FAQ_CATEGORIES.flatMap(cat => cat.items);

export default function FaqPage() {
    return (
        <InfoPage title="Help Center &amp; Frequently Asked Questions" containerVariant="md">
            {/* Schema.org FAQPage JSON-LD Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: toSafeJsonLd({
                        "@context": "https://schema.org",
                        "@type": "FAQPage",
                        "mainEntity": ALL_FAQS.map(faq => ({
                            "@type": "Question",
                            "name": faq.question,
                            "acceptedAnswer": {
                                "@type": "Answer",
                                "text": faq.answer
                            }
                        }))
                    }),
                }}
            />

            <div className="flex flex-col gap-8 not-prose">
                <p className="text-foreground-secondary text-body leading-relaxed">
                    Everything you need to know about buying electronics spare parts, listing inventory, booking verified technicians, and staying safe on Esparex.
                </p>

                {/* Quick Category Navigation Pills */}
                <div className="flex flex-wrap gap-2 p-4 rounded-2xl bg-muted/40 border border-border">
                    <span className="text-tiny font-bold uppercase tracking-wider text-foreground-subtle self-center mr-1">Jump to:</span>
                    {FAQ_CATEGORIES.map(cat => (
                        <a
                            key={cat.id}
                            href={`#${cat.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-medium bg-card border border-border text-foreground-secondary hover:text-primary hover:border-primary/40 transition-colors shadow-sm"
                        >
                            <cat.icon className="size-[theme(spacing[3.5])] text-primary shrink-0" />
                            <span>{cat.title}</span>
                        </a>
                    ))}
                </div>

                <FaqSections categories={FAQ_CATEGORIES} />

                {/* Support Contact Box */}
                <div className="p-6 bg-card border border-border rounded-2xl text-center shadow-sm flex flex-col gap-3">
                    <h3 className="text-body-lg font-bold text-foreground">Still have questions?</h3>
                    <p className="text-caption text-foreground-secondary max-w-md mx-auto leading-relaxed">
                        Our customer support and trust &amp; safety team are ready to assist you with any platform inquiries or technical assistance.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <Link
                            href="/contact"
                            className="inline-flex items-center justify-center min-h-11 px-5 rounded-lg bg-primary text-primary-foreground font-semibold text-caption hover:bg-primary/90 transition-colors shadow-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                            Contact Support Desk
                        </Link>
                        <Link
                            href="/safety-tips"
                            className="inline-flex items-center justify-center min-h-11 px-5 rounded-lg bg-muted text-foreground font-semibold text-caption hover:bg-muted/80 border border-border transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                            Read Safety Guidelines
                        </Link>
                    </div>
                </div>
            </div>
        </InfoPage>
    );
}
