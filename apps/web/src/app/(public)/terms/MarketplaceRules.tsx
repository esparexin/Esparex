import { LEGAL_COMPANY_NAME, LEGAL_SUPPORT_EMAIL, LEGAL_GRIEVANCE_EMAIL } from "@/lib/legal";

export function MarketplaceRules() {
    return (
        <>
            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">5. Prohibited Products, Services &amp; Content</h2>
                <p className="mb-3">
                    Esparex enforces a zero-tolerance policy against illegal, hazardous, or fraudulent listings. You agree NOT to post, offer, sell, or solicit any of the following on the Platform:
                </p>

                <div className="flex flex-col md:flex-row gap-3 text-caption">
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Stolen &amp; Illicit Goods</p>
                        <p className="text-foreground-secondary">Stolen devices, lost property, blacklisted/blocked devices, or spare parts sourced from illegal salvage or theft.</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Counterfeit &amp; Trademark Infringements</p>
                        <p className="text-foreground-secondary">Fake or clone devices, unauthorized replicas, or aftermarket parts deceitfully branded with OEM logos.</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Cybercrime &amp; Unlawful Services</p>
                        <p className="text-foreground-secondary">IMEI altering/spoofing tools, iCloud/FRP bypass unlocking for stolen devices, SIM cloning, spyware, or hacking utilities.</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Dangerous &amp; Non-Electronics Items</p>
                        <p className="text-foreground-secondary">Damaged/swollen hazardous batteries, weapons, fireworks, adult/pornographic items, prescription pharmaceuticals, or non-tech items.</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Scams &amp; Financial Schemes</p>
                        <p className="text-foreground-secondary">Advance-fee demands, fake lottery/investment schemes, multi-level marketing (MLM), or deceptive business loan offers.</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-destructive/5 border border-destructive/20">
                        <p className="font-bold text-foreground mb-1">🚫 Abusive &amp; Defamatory Material</p>
                        <p className="text-foreground-secondary">Hate speech, harassment, profanity, threats, discriminatory content, or personal contact info published without consent.</p>
                    </div>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">6. User Responsibilities &amp; Code of Conduct</h2>
                <div className="flex flex-col gap-3 text-caption">
                    <p className="text-body text-foreground-secondary">All users must conduct themselves with honesty, integrity, and safety:</p>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5">
                        <li><strong>Sellers:</strong> Must promptly update or mark listings as &quot;Sold&quot; when items are no longer available. Must accurately describe warranty coverage and honor agreed repair timelines.</li>
                        <li><strong>Buyers:</strong> Must physically inspect and test devices or replacement parts before completing payment. Do not send advance payments to unknown sellers without inspection.</li>
                        <li><strong>Communication:</strong> All negotiations should take place through the built-in Esparex chat system. Moving conversations to external unmonitored channels reduces our ability to assist in fraud investigations.</li>
                        <li><strong>No Spamming:</strong> Flooding the platform with duplicate listings, automated messaging, or scraping marketplace data is strictly prohibited.</li>
                    </ul>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">7. Paid Services, Spotlight Ads &amp; No-Refund Policy</h2>
                <div className="p-4 rounded-xl bg-card border border-border flex flex-col gap-3">
                    <p className="text-body font-semibold text-foreground">
                        Premium Marketplace Features:
                    </p>
                    <p className="text-caption text-foreground-secondary">
                        While standard listing on Esparex is free, we offer optional paid value-added services, including <strong>Spotlight Featured Ads</strong>, search ranking boosts, and <strong>Verified Business Storefront subscriptions</strong>.
                    </p>
                    <div className="p-3 rounded-lg bg-muted/60 border border-border text-caption">
                        <p className="font-bold text-foreground">⚠️ Strict No-Refund Policy:</p>
                        <p className="text-foreground-secondary mt-1">
                            All payments made for Spotlight ads, listing promotions, boost credits, and business storefront subscriptions are <strong>final, non-transferable, and non-refundable</strong> once the campaign is activated, published, or served on the Platform. We do not provide refunds or credits for partially used subscription periods, early ad removals by the user, or listings removed due to policy violations.
                        </p>
                        <p className="text-foreground-secondary mt-1">
                            <em>Exception:</em> In the verified event of a technical billing error resulting in duplicate charges for the exact same transaction, affected users may contact <a href={`mailto:${LEGAL_SUPPORT_EMAIL}`} className="text-link-dark underline underline-offset-2">{LEGAL_SUPPORT_EMAIL}</a> within 7 days with payment proof for a direct reversal.
                        </p>
                    </div>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">8. Content Moderation &amp; Enforcement Actions</h2>
                <p className="mb-2">
                    To maintain trust and safety, Esparex operates a hybrid automated AI and human moderation system:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-1.5 text-caption">
                    <li><strong>Automated Screening:</strong> Images and text are evaluated by AI classifiers to flag prohibited goods, nudity, violence, text in images, and duplicate listings.</li>
                    <li><strong>Moderation States:</strong> Listings may be marked as <em>Live</em>, <em>Held for Review</em>, <em>Rejected</em>, or <em>Community Hidden</em> based on moderation scores and user reports.</li>
                    <li><strong>Enforcement Rights:</strong> Esparex reserves the absolute right, without liability or prior notice, to edit, refuse, remove, or deactivate any listing, and to suspend or permanently ban any user account that violates these Terms, community safety, or Indian law.</li>
                </ul>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">9. Intellectual Property &amp; User Content License</h2>
                <div className="flex flex-col gap-3 text-caption">
                    <p>
                        <strong>Esparex IP:</strong> All platform software, user interface design, logos, icons, trademarks, databases, and proprietary algorithms are the exclusive property of {LEGAL_COMPANY_NAME} and protected under Indian and international intellectual property laws.
                    </p>
                    <p>
                        <strong>User-Generated Content License:</strong> You retain ownership of the photos, descriptions, and text you upload. However, by posting on Esparex, you grant us a non-exclusive, worldwide, royalty-free, perpetual license to host, display, index, format, resize, and distribute your content across our platform and search engines for the purpose of operating and promoting the marketplace.
                    </p>
                    <p>
                        <strong>IP Infringement / Takedown Requests:</strong> If you believe your trademark or copyrighted work has been infringed by a listing, please notify our Grievance Officer at <a href={`mailto:${LEGAL_GRIEVANCE_EMAIL}`} className="text-link-dark underline underline-offset-2">{LEGAL_GRIEVANCE_EMAIL}</a> with proof of ownership and the exact listing URL for immediate takedown review.
                    </p>
                </div>
            </section>
        </>
    );
}
