import { FraudAndMeetupSafety } from "./FraudAndMeetupSafety";
import { TradingGuidelines } from "./TradingGuidelines";
import type { Metadata } from "next";
import { InfoPage } from "@/components/common/InfoPage";
import { AlertTriangle, Flag, HelpCircle } from "@esparex/ui";
import { LEGAL_GRIEVANCE_EMAIL, LEGAL_SUPPORT_PHONE } from "@/lib/legal";
import { buildWebPageSchema } from "@/lib/seo/schemaBuilders";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";

export const metadata: Metadata = {
    title: "Trust & Safety Guidelines",
    description: "Essential safety guidelines, scam prevention tips, meetup checklists, and reporting procedures for buying and selling electronics on Esparex.",
    alternates: { canonical: toCanonicalUrl('/safety-tips') },
    openGraph: {
        title: "Trust & Safety Guidelines | Esparex",
        description: "Stay secure on Esparex. Learn how to verify sellers, avoid online payment scams, inspect spare parts safely, and report suspicious listings.",
        url: toCanonicalUrl('/safety-tips'),
        images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    },
};

const safetyTipsSchema = buildWebPageSchema({
    name: "Trust & Safety Guidelines | Esparex",
    description: "Essential safety guidelines, scam prevention tips, meetup checklists, and reporting procedures for buying and selling electronics on Esparex.",
    url: toCanonicalUrl('/safety-tips'),
    datePublished: "2026-08-26",
    dateModified: "2026-08-26",
});

export default function SafetyTipsPage() {
    return (
        <InfoPage title="Trust &amp; Safety Guidelines" containerVariant="md">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: toSafeJsonLd(safetyTipsSchema) }}
            />
            {/* Safety Commitment Banner */}
            <div className="flex items-start gap-3.5 bg-warning/10 border border-warning/30 rounded-2xl p-4 sm:p-5 not-prose shadow-sm">
                <div className="h-10 w-10 rounded-xl bg-warning/20 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="h-5 w-5 text-warning-dark dark:text-warning" aria-hidden="true" />
                </div>
                <div>
                    <h2 className="text-body-lg font-bold text-foreground mb-1">Our Commitment to Community Safety</h2>
                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        Esparex actively verifies business sellers with statutory KYC and GST checks, scans listings with AI visual moderation, and monitors chat for fraud patterns. However, staying informed and vigilant during physical meetups and digital payments is your strongest protection against scams.
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-8 not-prose">
                <TradingGuidelines />
                <FraudAndMeetupSafety />
                {/* Reporting & Grievance Mechanism */}
                <section className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Flag className="h-[18px] w-[18px] text-primary" />
                        </div>
                        <h3 className="text-h3 font-bold text-foreground">How to Report Abuse or Scams</h3>
                    </div>
                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        If you encounter a suspicious listing, counterfeit product, abusive chat message, or fraud attempt on Esparex, report it immediately:
                    </p>
                    <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-caption text-foreground-secondary">
                        <li>Click the <strong>Report</strong> flag icon located on any listing page or in your active chat header.</li>
                        <li>Select the applicable violation reason: <em>Spam, Scam, Prohibited Item, Offensive Content, Misleading Info, or Sold Elsewhere</em>.</li>
                        <li>Provide details and submit. Our Trust &amp; Safety team investigates flagged reports and removes non-compliant listings.</li>
                    </ol>
                    <p className="text-caption text-foreground-secondary pt-1">
                        For urgent escalation or cybercrime grievances, email our Grievance Officer at <a href={`mailto:${LEGAL_GRIEVANCE_EMAIL}`} className="text-link-dark underline underline-offset-2">{LEGAL_GRIEVANCE_EMAIL}</a> or call <a href={`tel:${LEGAL_SUPPORT_PHONE.replace(/\s+/g, '')}`} className="text-link-dark underline underline-offset-2">{LEGAL_SUPPORT_PHONE}</a>.
                    </p>
                </section>

                {/* Child Safety & Minor Protection */}
                <section className="p-5 rounded-2xl bg-muted/40 border border-border">
                    <div className="flex items-center gap-2 mb-2">
                        <HelpCircle className="h-[18px] w-[18px] text-foreground-subtle" />
                        <h4 className="text-body font-bold text-foreground">Child &amp; Minor Safety Policy</h4>
                    </div>
                    <p className="text-caption text-foreground-secondary leading-relaxed">
                        Esparex is strictly an 18+ marketplace. Minors are prohibited from conducting unattended physical meetups or financial transactions without direct parent or legal guardian supervision. We actively cooperate with cyber police authorities to prevent any illicit activity involving minors.
                    </p>
                </section>
            </div>
        </InfoPage>
    );
}
