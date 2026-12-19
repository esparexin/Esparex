import Link from "next/link";
import { LEGAL_COMPANY_NAME } from "@/lib/legal";

export function AccountAndPostingTerms() {
    return (
        <>
            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">1. Agreement to Terms &amp; Eligibility</h2>
                <p className="mb-3">
                    These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;User&quot;, &quot;you&quot;, or &quot;your&quot;) and {LEGAL_COMPANY_NAME} (&quot;Esparex&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), governing your access to and use of the Esparex website (<Link href="/" className="text-link-dark underline underline-offset-2">esparex.in</Link>), mobile applications, APIs, and associated marketplace services (collectively, the &quot;Platform&quot;).
                </p>
                <p className="mb-3">
                    <strong>Age Requirement:</strong> By registering an account or using the Platform, you represent and warrant that you are at least <strong>18 years of age</strong> and have the legal capacity to enter into a valid contract under the Indian Contract Act, 1872. If you are under 18, you may use the Platform only under the direct supervision and with the express consent of a parent or legal guardian who agrees to be bound by these Terms.
                </p>
                <p>
                    If you do not agree to these Terms in their entirety, you must discontinue accessing and using the Platform immediately.
                </p>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">2. Platform Nature &amp; Intermediary Status</h2>
                <p className="mb-3">
                    Esparex functions strictly as an <strong>online marketplace intermediary</strong> as defined under Section 2(1)(w) and Section 79 of the Information Technology Act, 2000. Our platform provides discovery, catalog search, listing display, and real-time chat communication infrastructure to connect independent buyers, individual sellers, technicians, and verified wholesale suppliers of electronics, smartphone parts, and repair services.
                </p>
                <div className="p-4 rounded-xl bg-card border border-border flex flex-col gap-2 text-caption">
                    <p className="font-semibold text-foreground">Important Marketplace Disclaimers:</p>
                    <ul className="list-disc pl-5 flex flex-col gap-1 text-foreground-secondary">
                        <li>Esparex is <strong>not an auctioneer, retailer, or manufacturer</strong> of the products or services listed on the Platform.</li>
                        <li>Esparex is <strong>not a party to any transaction</strong>, sales contract, delivery arrangement, or repair agreement negotiated between buyers and sellers.</li>
                        <li>We do not take physical custody or title of any listed item, nor do we guarantee the quality, safety, genuineness, legal ownership, or functionality of goods advertised by third-party users.</li>
                        <li>All peer-to-peer trades, on-site repairs, and financial payments are conducted directly between users at their sole discretion and risk.</li>
                    </ul>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">3. User Accounts &amp; Identity Verification</h2>
                <div className="flex flex-col gap-3">
                    <p>
                        To post listings, respond to ads, or communicate with other users, you must register for an Esparex account using a valid 10-digit Indian mobile number authenticated via One-Time Password (OTP).
                    </p>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5 text-caption">
                        <li><strong>Account Security:</strong> You are solely responsible for maintaining the confidentiality of your mobile authentication codes and the security of devices used to access your account. You agree to notify us immediately of any unauthorized access.</li>
                        <li><strong>Single Account Policy:</strong> Each user is permitted one primary account. Creating duplicate, fraudulent, or automated bot accounts is strictly prohibited and will result in immediate termination of all associated profiles.</li>
                        <li><strong>Business Verification &amp; KYC:</strong> Users registering as a commercial business, wholesale supplier, or repair workshop must provide accurate, government-issued credentials (e.g., GSTIN, Shop &amp; Establishment Act license). Providing counterfeit, expired, or third-party business documents will result in an immediate permanent ban and referral to statutory authorities where appropriate.</li>
                    </ul>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">4. Posting &amp; Advertisement Policies</h2>
                <p className="mb-3">
                    All listings posted on Esparex must adhere to our standardized quality, safety, and transparency rules:
                </p>

                <div className="flex flex-col gap-3">
                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">A. Permitted Categories</h3>
                        <p className="text-caption text-foreground-secondary">
                            Listings must relate directly to consumer electronics, smartphones, tablets, laptops, genuine electronic spare parts (displays, batteries, charging ports, motherboards, ICs, flex cables, housings), repair tools, testing equipment, or certified electronic repair services.
                        </p>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">B. Accurate Descriptions &amp; Part Authenticity</h3>
                        <p className="text-caption text-foreground-secondary mb-2">
                            Sellers must explicitly and accurately declare the true condition of every item:
                        </p>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li><strong>OEM / Original:</strong> Official parts produced by or for the original device manufacturer.</li>
                            <li><strong>Refurbished:</strong> Previously used components restored to full working order with disclosed grade.</li>
                            <li><strong>Compatible / Aftermarket:</strong> Third-party replacement components. Must NOT be falsely labeled as OEM.</li>
                            <li><strong>For Parts / Non-Working:</strong> Faulty or stripped units intended for component extraction.</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">C. Image &amp; Media Requirements</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li>Sellers must upload clear, original photographs of the <strong>actual item</strong> being sold. Minimum 1 photo, maximum 5 photos (up to 5MB per image).</li>
                            <li>Stock photos, generic internet renders, or heavily edited images that conceal defects are prohibited.</li>
                            <li>Images containing phone numbers, URL links, competitor watermarks, QR codes, or misleading text overlays are strictly forbidden and will be rejected by our automated moderation engine.</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">D. Content &amp; Pricing Rules</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li><strong>Title:</strong> Minimum 10 characters, maximum 80 characters. Must clearly state the brand, model, and item name. No phone numbers, links, or repetitive keyword spam.</li>
                            <li><strong>Description:</strong> Minimum 20 characters, maximum 500 characters. Must describe condition, device fitment, included accessories, and faults.</li>
                            <li><strong>Transparent Pricing:</strong> Prices must be quoted accurately in Indian Rupees (INR). Posting deceptive &quot;₹1&quot; or &quot;Free&quot; placeholder pricing for high-value items is prohibited.</li>
                        </ul>
                    </div>
                </div>
            </section>
        </>
    );
}
