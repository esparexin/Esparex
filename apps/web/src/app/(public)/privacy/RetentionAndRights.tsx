export function RetentionAndRights() {
    return (
        <>
            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">5. Data Retention Schedule</h2>
                <p className="mb-3">
                    We retain personal data only for as long as necessary to fulfill marketplace operations, comply with statutory tax and accounting requirements, and resolve legal disputes:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-caption border-collapse border border-border rounded-xl">
                        <thead>
                            <tr className="bg-muted/50 border-b border-border">
                                <th className="p-3 font-semibold text-foreground">Data Category</th>
                                <th className="p-3 font-semibold text-foreground">Retention Period</th>
                                <th className="p-3 font-semibold text-foreground">Purpose &amp; Authority</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            <tr>
                                <td className="p-3 font-medium text-foreground">Active User Profiles</td>
                                <td className="p-3">Duration of active account</td>
                                <td className="p-3">Platform service delivery</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-medium text-foreground">Deleted Account Archives</td>
                                <td className="p-3">Up to 180 days post-deletion</td>
                                <td className="p-3">Fraud investigation, dispute defense &amp; audit trails</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-medium text-foreground">Invoicing &amp; Tax Records</td>
                                <td className="p-3">8 years</td>
                                <td className="p-3">Indian GST &amp; Income Tax statutory requirements</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-medium text-foreground">Business KYC Submissions</td>
                                <td className="p-3">Active status + 5 years post-closure</td>
                                <td className="p-3">Intermediary compliance &amp; merchant verification records</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-medium text-foreground">In-App Chat Logs</td>
                                <td className="p-3">180 days to 1 year (auto-purged)</td>
                                <td className="p-3">Abuse monitoring, spam detection &amp; dispute mediation</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-medium text-foreground">Technical &amp; Security Logs</td>
                                <td className="p-3">180 days</td>
                                <td className="p-3">CERT-In &amp; IT security compliance directives</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">6. Cookies &amp; Tracking Technologies</h2>
                <p className="mb-2">
                    Esparex uses cookies and local storage tokens to deliver a reliable, secure user experience:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-1.5 text-caption">
                    <li><strong>Essential Cookies:</strong> Required for account authentication, CSRF security, maintaining your active session, and managing cookie consent preferences. These cannot be disabled.</li>
                    <li><strong>Functional Storage:</strong> Stores your local UI preferences, such as Dark/Light theme mode and last-searched city, directly in your browser.</li>
                    <li><strong>Anonymous Analytics:</strong> Aggregated, non-personally identifiable metrics (such as page view counts and ad impression frequencies) to optimize search performance.</li>
                </ul>
                <p className="text-caption mt-2">
                    You can manage or decline non-essential cookies via our on-screen Cookie Preferences banner or configure your browser settings to refuse cookies.
                </p>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">7. Your Privacy Rights &amp; Data Deletion</h2>
                <p className="mb-3">
                    Under the Digital Personal Data Protection Act, 2023, you have clear rights regarding your personal data:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-2 text-caption">
                    <li><strong>Right to Access &amp; Summary:</strong> You may view your profile, active listings, and account metadata at any time in Account Settings.</li>
                    <li><strong>Right to Rectification:</strong> You can edit your name, contact details, shop address, and listing information directly from your dashboard.</li>
                    <li><strong>Right to Erasure (Account Deletion):</strong> You can permanently delete your Esparex account and associated personal data by visiting <em>Account Settings &rarr; Delete Account</em>. Upon confirmation, active listings are removed immediately, and identifiable data is wiped according to our retention schedule.</li>
                    <li><strong>Right to Withdraw Consent:</strong> You may withdraw consent for optional communications or phone visibility at any time through your profile settings.</li>
                    <li><strong>Right to Nominate:</strong> You have the right to nominate an individual to manage your account in the event of incapacity or death.</li>
                </ul>
            </section>

            <section>
                <h2 className="text-h3 font-bold text-foreground mb-3">8. Security Safeguards</h2>
                <p className="mb-2">
                    We implement multi-layered technical, administrative, and physical security measures to protect your data against unauthorized access, loss, or alteration:
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-1 text-caption">
                    <li>All data in transit is encrypted using modern TLS (Transport Layer Security) 1.3 protocols with HTTPS enforcement.</li>
                    <li>Databases are hosted in secured VPC networks with strict role-based access control and principle of least privilege.</li>
                    <li>Automated visual and text classifiers continuously inspect uploads for malicious payloads, spam, and prohibited materials.</li>
                    <li>Periodic vulnerability assessments and dependency audits are conducted across our codebase.</li>
                </ul>
            </section>
        </>
    );
}
