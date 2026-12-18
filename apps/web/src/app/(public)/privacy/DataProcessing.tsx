
export function DataProcessing() {
    return (
        <>
            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">1. Information We Collect</h2>
                <p className="mb-3">
                    We collect only the minimum necessary information required to provide, secure, and improve the Esparex marketplace:
                </p>

                <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">A. Account &amp; Identity Information</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li><strong>Mobile Phone Number:</strong> Used as your primary unique identifier for secure, passwordless OTP (One-Time Password) authentication.</li>
                            <li><strong>Profile Details:</strong> Your display name, optional email address, and profile photo or avatar.</li>
                            <li><strong>Account Preferences:</strong> Notification choices, mobile number visibility settings (show, hide, or on-request), and search filter preferences.</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">B. Business Verification &amp; KYC Documentation</h3>
                        <p className="text-caption text-foreground-secondary mb-2">
                            For sellers and technicians applying for a <strong>Verified Business Storefront</strong> badge, we collect statutory verification records:
                        </p>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li>Registered business name, trade name, and business category (Retailer, Wholesaler, Repair Center).</li>
                            <li>Goods and Services Tax Identification Number (GSTIN).</li>
                            <li>Shop &amp; Establishment Act license or equivalent local trade certificates.</li>
                            <li>Physical shop/workshop address, business telephone, operating hours, and authorized contact person name.</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">C. Listing &amp; Catalog Content</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li>Product titles, descriptions, condition disclosures (Brand New, Refurbished, OEM Pull, Compatible/Aftermarket, For Parts).</li>
                            <li>Device brand, model hierarchy, spare part sub-types, pricing in INR, and warranty terms.</li>
                            <li>Photographs and media uploaded to showcase items or repair workshops.</li>
                            <li>Listing location metadata (City, State, Locality, and geo-coordinates for distance calculations).</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">D. Communications &amp; Safety Metadata</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li>In-app chat messages, offer exchanges, and interaction timestamps sent between buyers and sellers.</li>
                            <li>Community reports, dispute complaints, and feedback submitted regarding fraudulent listings or abusive behavior.</li>
                        </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border">
                        <h3 className="text-body font-bold text-foreground mb-1">E. Technical, Device &amp; Security Data</h3>
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-caption text-foreground-secondary">
                            <li>IP addresses, browser type and version, device model, operating system, and network carrier.</li>
                            <li>Access logs, API request telemetry, crash logs, and referral source URLs.</li>
                            <li>Approximate geographic location derived from IP or device GPS (when explicitly permitted for hyper-local search).</li>
                        </ul>
                    </div>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">2. Legal Grounds for Processing Data</h2>
                <p className="mb-3">
                    We process your personal information under the following lawful bases recognized by Indian law:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-2 text-caption">
                    <li><strong>Contractual Performance:</strong> To create your account, publish your listings, connect you with buyers/sellers, and facilitate communications.</li>
                    <li><strong>User Consent:</strong> For specific features such as precise geolocation, promotional notifications, and optional analytics cookies.</li>
                    <li><strong>Legal &amp; Statutory Compliance:</strong> To comply with mandatory requirements under the Information Technology Act 2000, Intermediary Guidelines 2021, GST laws, CERT-In cybersecurity directives, and lawful law-enforcement requests.</li>
                    <li><strong>Legitimate Interests:</strong> To detect fraud, block prohibited listings, enforce platform security, resolve disputes, and maintain a trusted marketplace ecosystem.</li>
                </ul>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">3. How We Use Your Information</h2>
                <p className="mb-2">
                    We use the information we collect for specific, legitimate marketplace purposes:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-1.5 text-caption">
                    <li>To authenticate your identity and protect user accounts against unauthorized takeovers.</li>
                    <li>To display relevant spare parts, devices, and repair technicians based on your city or search radius.</li>
                    <li>To facilitate real-time chat communication and price negotiation between prospective buyers and sellers.</li>
                    <li>To verify business authenticity through manual and automated KYC checks, awarding verified trust badges.</li>
                    <li>To perform automated AI-assisted scanning and human moderation of listings, photos, and messages to prevent counterfeit sales, scams, stolen goods, and abusive content.</li>
                    <li>To securely process payments for optional premium features (such as Spotlight Ads and Business Subscriptions). Payments are handled via authorized payment gateways; Esparex never stores raw credit/debit card numbers or bank PINs.</li>
                    <li>To send important transactional notifications, security alerts, and customer support responses.</li>
                </ul>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">4. Information Sharing &amp; Third Parties</h2>
                <div className="p-4 rounded-xl bg-card border border-border mb-4">
                    <p className="text-caption font-semibold text-foreground">
                        🔒 <strong>Our Zero-Sale Commitment:</strong> Esparex does NOT sell, rent, monetize, or trade your personal data, phone numbers, or email addresses to third-party marketing companies, brokers, or external advertising networks.
                    </p>
                </div>
                <p className="mb-3">We share data strictly in the following limited circumstances:</p>
                <ul className="list-disc pl-5 flex flex-col gap-2 text-caption">
                    <li><strong>With Other Platform Users:</strong> Your display name, city/state, member since date, and active public listings are visible to facilitate trades. Your phone number is ONLY shared if you select the &quot;Show&quot; or &quot;On-Request&quot; visibility setting in your profile.</li>
                    <li><strong>With Infrastructure &amp; Cloud Partners:</strong> We utilize secure enterprise cloud infrastructure (e.g., AWS Asia Pacific data centers in India) for data storage, media hosting, and verified SMS/OTP delivery services. All service providers operate under strict confidentiality and security agreements.</li>
                    <li><strong>Statutory Authorities &amp; Law Enforcement:</strong> We disclose information when legally required by a valid court order, warrant, summons, or statutory directive from recognized law enforcement agencies under Indian law.</li>
                    <li><strong>Business Reorganization:</strong> In the event of a merger, acquisition, asset transfer, or corporate restructuring, user information will remain subject to the commitments outlined in this Privacy Policy.</li>
                </ul>
            </section>
        </>
    );
}
