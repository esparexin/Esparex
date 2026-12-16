import { ShieldCheck, Search } from "@esparex/ui";

export function TradingGuidelines() {
    return (
        <>
            {/* Golden Rules: Buyers vs Sellers */}
            <div className="flex flex-col md:flex-row gap-6">
                {/* Buyer Rules */}
                <div className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-success/10 flex items-center justify-center">
                            <ShieldCheck className="h-[18px] w-[18px] text-success" />
                        </div>
                        <h3 className="text-h3 font-bold text-foreground">Golden Rules for Buyers</h3>
                    </div>
                    <ul className="flex flex-col gap-3 text-caption text-foreground-secondary">
                        <li className="flex items-start gap-2">
                            <span className="text-foreground font-bold mt-0.5">1.</span>
                            <div>
                                <strong className="text-foreground">Never Send Advance Payments:</strong> Do not transfer money (via UPI, bank transfer, or gift cards) prior to physically inspecting and testing the spare part or device in person.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-foreground font-bold mt-0.5">2.</span>
                            <div>
                                <strong className="text-foreground">Look for the Verified Business Shield:</strong> For critical parts (screens, motherboards), prioritize sellers bearing the green <span className="font-semibold text-foreground">&quot;Verified Business&quot;</span> badge with verified GSTIN and shop registration.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-foreground font-bold mt-0.5">3.</span>
                            <div>
                                <strong className="text-foreground">Keep Chat On-Platform:</strong> Avoid moving negotiations immediately to WhatsApp or Telegram. Keeping records within Esparex chat ensures you are protected in case a dispute arises.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-foreground font-bold mt-0.5">4.</span>
                            <div>
                                <strong className="text-foreground">Verify Model Fitment:</strong> Check exact device model numbers (e.g., SM-G991B vs SM-G991U) before purchasing displays, charging flexes, or batteries to ensure fitting.
                            </div>
                        </li>
                    </ul>
                </div>

                {/* Seller Rules */}
                <div className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Search className="h-[18px] w-[18px] text-primary" />
                        </div>
                        <h3 className="text-h3 font-bold text-foreground">Golden Rules for Sellers</h3>
                    </div>
                    <ul className="flex flex-col gap-3 text-caption text-foreground-secondary">
                        <li className="flex items-start gap-2">
                            <span className="text-primary font-bold mt-0.5">1.</span>
                            <div>
                                <strong className="text-foreground">Verify Inbound Bank SMS:</strong> Never rely on payment screenshots shown by the buyer. Always check your own bank app or official bank SMS to confirm funds have credited before handing over the item.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-primary font-bold mt-0.5">2.</span>
                            <div>
                                <strong className="text-foreground">Disclose Part Authenticity:</strong> Always declare whether a part is original OEM, refurbished, or compatible aftermarket. Accurate disclosures build long-term reputation and prevent disputes.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-primary font-bold mt-0.5">3.</span>
                            <div>
                                <strong className="text-foreground">Protect Personal Address:</strong> Individual sellers should share public meeting spots rather than private home addresses. Commercial sellers should list their verified shop location.
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-primary font-bold mt-0.5">4.</span>
                            <div>
                                <strong className="text-foreground">Beware of Fake QR Codes:</strong> Remember: you <em>never</em> need to enter your UPI PIN or scan a QR code to &quot;receive&quot; money. Scanning a QR code always debits your account.
                            </div>
                        </li>
                    </ul>
                </div>
            </div>
        </>
    );
}
