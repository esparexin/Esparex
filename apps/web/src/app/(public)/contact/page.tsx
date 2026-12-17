import { ContactChannels } from "./ContactChannels";
import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/common/InfoPage";
import { ShieldCheck, HelpCircle } from "@esparex/ui";
import { LegalGrievanceCard } from "@/components/common/LegalGrievanceCard";
import { buildContactPageSchema } from "@/lib/seo/schemaBuilders";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";

export const metadata: Metadata = {
    title: "Contact Us & Grievance Redressal",
    description: "Get in touch with the Esparex customer support, B2B wholesale partnerships, or statutory Grievance Redressal desk.",
    alternates: { canonical: toCanonicalUrl('/contact') },
    openGraph: {
        title: "Contact Us & Grievance Redressal | Esparex",
        description: "Official contact information, customer support phone, B2B business inquiries, and Grievance Officer details for Esparex.",
        url: toCanonicalUrl('/contact'),
        images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    },
};

const contactPageSchema = buildContactPageSchema();

export default function ContactPage() {
    return (
        <InfoPage title="Contact Us &amp; Help Desk" containerVariant="md">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: toSafeJsonLd(contactPageSchema) }}
            />
            <div className="flex flex-col gap-8 not-prose">
                <p className="text-body text-foreground-secondary leading-relaxed">
                    Have questions about an ad, need assistance with your account, or want to partner as a verified wholesale distributor or repair center? We are here to help.
                </p>

                <ContactChannels />
                {/* Statutory Grievance Redressal Desk */}
                <div className="p-6 rounded-2xl bg-muted/30 border border-border shadow-sm flex flex-col gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <ShieldCheck className="h-[18px] w-[18px] text-primary" />
                        </div>
                        <h2 className="text-h3 font-bold text-foreground">Statutory Grievance Redressal Desk</h2>
                    </div>

                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        In accordance with the Information Technology Act, 2000 and Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and the Digital Personal Data Protection Act, 2023, users may submit legal notices, copyright takedown requests, or consumer complaints to our designated Grievance Officer:
                    </p>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <LegalGrievanceCard />
                    </div>
                </div>

                {/* Quick Help Links */}
                <div className="flex flex-wrap items-center justify-center gap-4 text-caption text-foreground-secondary pt-2">
                    <Link href="/faq" className="hover:text-primary transition-colors flex items-center gap-1.5">
                        <HelpCircle className="size-[theme(spacing[3.5])]" />
                        Browse Help Center &amp; FAQ
                    </Link>
                    <span>•</span>
                    <Link href="/safety-tips" className="hover:text-primary transition-colors">
                        Read Safety Tips
                    </Link>
                    <span>•</span>
                    <Link href="/terms" className="hover:text-primary transition-colors">
                        Terms of Service
                    </Link>
                    <span>•</span>
                    <Link href="/privacy" className="hover:text-primary transition-colors">
                        Privacy Policy
                    </Link>
                </div>
            </div>
        </InfoPage>
    );
}
