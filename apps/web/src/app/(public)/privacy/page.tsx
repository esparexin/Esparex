import { RetentionAndRights } from "./RetentionAndRights";
import { DataProcessing } from "./DataProcessing";
import { InfoPage } from "@/components/common/InfoPage";
import { Metadata } from 'next';
import Link from "next/link";
import { LegalGrievanceCard } from "@/components/common/LegalGrievanceCard";
import { LEGAL_LAST_UPDATED, LEGAL_EFFECTIVE_DATE, LEGAL_COMPANY_NAME } from "@/lib/legal";
import { buildWebPageSchema } from "@/lib/seo/schemaBuilders";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";

export const metadata: Metadata = {
    title: 'Privacy Policy',
    description: 'Understand how Esparex collects, uses, stores, protects, and deletes your personal and business data. Read our complete privacy practices, data retention schedule, and user rights.',
    alternates: { canonical: toCanonicalUrl('/privacy') },
    openGraph: {
        title: 'Privacy Policy | Esparex',
        description: 'Read the official Esparex Privacy Policy for electronic spare parts and repair services marketplace.',
        url: toCanonicalUrl('/privacy'),
        images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    },
};

const privacyPageSchema = buildWebPageSchema({
    name: "Privacy Policy | Esparex",
    description: "Understand how Esparex collects, uses, stores, protects, and deletes your personal and business data under DPDP Act 2023.",
    url: toCanonicalUrl('/privacy'),
    datePublished: "2026-08-26",
    dateModified: "2026-08-26",
});

export default function PrivacyPage() {
    return (
        <InfoPage title="Privacy Policy" lastUpdated={LEGAL_LAST_UPDATED} containerVariant="md">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: toSafeJsonLd(privacyPageSchema) }}
            />
            <div className="flex flex-col gap-8 text-foreground-secondary text-body leading-relaxed">
                {/* Notice Badge / Quick Intro */}
                <div className="p-4 rounded-2xl bg-muted/40 border border-border">
                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        <strong>Effective Date:</strong> {LEGAL_EFFECTIVE_DATE} | <strong>Governing Framework:</strong> Information Technology Act, 2000, Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and the Digital Personal Data Protection Act, 2023 (DPDP Act).
                    </p>
                </div>

                <section>
                    <p>
                        Welcome to {LEGAL_COMPANY_NAME} (&quot;Esparex&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;). Esparex is India&apos;s dedicated online marketplace connecting buyers, individual sellers, technicians, and verified wholesale suppliers of electronics, smartphone spare parts, and professional repair services.
                    </p>
                    <p className="mt-3">
                        This Privacy Policy describes in clear, transparent terms what personal information and data we collect, why we collect it, how it is processed and safeguarded, when it may be shared, how long it is retained, and how you can exercise your privacy and data protection rights under Indian law. By accessing or using our website (<Link href="/" className="text-link-dark underline underline-offset-2">esparex.in</Link>), mobile applications, or associated services (collectively, the &quot;Platform&quot;), you acknowledge that you have read and understood this Privacy Policy.
                    </p>
                </section>

                <DataProcessing />
                <RetentionAndRights />
                <section>
                    <h2 className="text-h3 font-bold text-foreground mb-3">9. Children&apos;s &amp; Minors&apos; Usage Restriction</h2>
                    <p>
                        Esparex is intended solely for individuals who are <strong>18 years of age or older</strong> and legally capable of entering into binding contracts under the Indian Contract Act, 1872. We do not knowingly solicit or collect personal information from children or minors under 18. If we discover that an account has been created by a minor without verified parental/guardian authorization, we will promptly deactivate the account and delete the associated data.
                    </p>
                </section>

                <section>
                    <h2 className="text-h3 font-bold text-foreground mb-3">10. Policy Changes &amp; Version Updates</h2>
                    <p>
                        We may update this Privacy Policy periodically to reflect technological changes, new platform features, or evolving statutory requirements. When material changes occur, we will update the &quot;Last updated&quot; date at the top of this page and post a prominent notice on our website or send an in-app alert. We encourage you to review this policy periodically.
                    </p>
                </section>

                <section className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                    <h2 className="text-h3 font-bold text-foreground mb-2">11. Grievance Redressal &amp; Nodal Contact</h2>
                    <p className="text-caption text-foreground-secondary mb-4">
                        In accordance with the Information Technology Act, 2000 and Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, the designated Grievance Officer for Esparex is:
                    </p>

                    <LegalGrievanceCard />
                </section>
            </div>
        </InfoPage>
    );
}
