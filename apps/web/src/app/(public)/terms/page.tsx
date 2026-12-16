import { MarketplaceRules } from "./MarketplaceRules";
import { AccountAndPostingTerms } from "./AccountAndPostingTerms";
import { InfoPage } from "@/components/common/InfoPage";
import { Metadata } from 'next';
import { LegalGrievanceCard } from "@/components/common/LegalGrievanceCard";
import { LEGAL_LAST_UPDATED, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";
import { buildWebPageSchema } from "@/lib/seo/schemaBuilders";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";

export const metadata: Metadata = {
    title: 'Terms of Service',
    description: 'Review the official Terms of Service, Marketplace User Agreement, and Ad Posting Rules for using Esparex — India\'s electronics and spare parts ecosystem.',
    alternates: { canonical: toCanonicalUrl('/terms') },
    openGraph: {
        title: 'Terms of Service | Esparex',
        description: 'Read the official Terms of Service and user agreement for the Esparex marketplace.',
        url: toCanonicalUrl('/terms'),
        images: [{ url: '/og-image.png', width: 1200, height: 630 }],
    },
};

const termsPageSchema = buildWebPageSchema({
    name: "Terms of Service | Esparex",
    description: "Review the official Terms of Service, Marketplace User Agreement, and Intermediary Guidelines for Esparex under the IT Act 2000.",
    url: "https://esparex.in/terms",
    datePublished: "2026-08-26",
    dateModified: "2026-08-26",
});

export default function TermsPage() {
    return (
        <InfoPage title="Terms of Service" lastUpdated={LEGAL_LAST_UPDATED} containerVariant="md">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: toSafeJsonLd(termsPageSchema) }}
            />
            <div className="flex flex-col gap-8 text-foreground-secondary text-body leading-relaxed">
                {/* Summary Notice */}
                <div className="p-4 rounded-2xl bg-muted/40 border border-border">
                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        <strong>Effective Date:</strong> {LEGAL_EFFECTIVE_DATE} | <strong>Legal Jurisdiction:</strong> Courts of Hyderabad, Telangana, India.
                        <br />
                        Please read these Terms of Service carefully before accessing or using the Esparex Platform.
                    </p>
                </div>

                <AccountAndPostingTerms />
                <MarketplaceRules />
                <section>
                    <h2 className="text-h3 font-bold text-foreground mb-3">10. Disclaimer of Warranties &amp; Limitation of Liability</h2>
                    <div className="p-4 rounded-xl bg-card border border-border flex flex-col gap-3 text-caption text-foreground-secondary">
                        <p>
                            <strong>&quot;AS IS&quot; Basis:</strong> The Esparex Platform is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without warranties of any kind, whether express, implied, statutory, or otherwise, including but not limited to the implied warranties of merchantability, fitness for a particular purpose, non-infringement, or uninterrupted availability.
                        </p>
                        <p>
                            <strong>Limitation of Liability:</strong> To the maximum extent permitted under applicable Indian law, neither Esparex nor its founders, directors, employees, or agents shall be liable for any direct, indirect, incidental, special, consequential, or punitive damages (including loss of profits, data loss, device damage, or personal injury) arising out of or in connection with:
                        </p>
                        <ul className="list-disc pl-5 flex flex-col gap-1">
                            <li>Your access to or inability to use the Platform;</li>
                            <li>Any transaction, exchange, payment, or interaction conducted between users;</li>
                            <li>The conduct, statements, or listings of any third-party user or technician;</li>
                            <li>Any defective, counterfeit, or malfunctioning electronics or spare parts purchased through third parties discovered on the Platform.</li>
                        </ul>
                    </div>
                </section>

                <section>
                    <h2 className="text-h3 font-bold text-foreground mb-3">11. Indemnification</h2>
                    <p className="text-caption">
                        You agree to defend, indemnify, and hold harmless Esparex, its officers, directors, employees, and agents from and against any claims, liabilities, damages, losses, costs, and expenses (including reasonable legal fees) arising out of or in any way connected with: (a) your access to or use of the Platform; (b) your violation of these Terms; (c) any content or listings you submit; or (d) your infringement of any third-party right or applicable Indian law.
                    </p>
                </section>

                <section>
                    <h2 className="text-h3 font-bold text-foreground mb-3">12. Governing Law &amp; Dispute Resolution</h2>
                    <p className="text-caption">
                        These Terms and any dispute or claim arising out of or related to your use of the Platform shall be governed by and construed in accordance with the <strong>laws of the Republic of India</strong>, without regard to its conflict of law principles. The competent <strong>courts situated in Hyderabad, Telangana, India</strong> shall have exclusive jurisdiction over any legal proceedings arising hereunder.
                    </p>
                </section>

                <section className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                    <h2 className="text-h3 font-bold text-foreground mb-2">13. Grievance Redressal &amp; Nodal Contact</h2>
                    <p className="text-caption text-foreground-secondary mb-4">
                        For any complaints, report of rule violations, legal notices, or consumer grievances regarding the Platform, please contact our designated Grievance Officer:
                    </p>

                    <LegalGrievanceCard />
                </section>
            </div>
        </InfoPage>
    );
}
