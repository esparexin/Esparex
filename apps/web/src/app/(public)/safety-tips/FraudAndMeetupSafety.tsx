import { MapPin, CreditCard, CheckCircle } from "@esparex/ui";

export function FraudAndMeetupSafety() {
    return (
        <>
            {/* Common Scams to Watch Out For */}
            <section className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                        <CreditCard className="h-[18px] w-[18px] text-destructive" />
                    </div>
                    <h3 className="text-h3 font-bold text-foreground">Recognizing Common Fraud Patterns</h3>
                </div>

                <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-[240px]">
                    <div className="p-4 rounded-xl bg-muted/40 border border-border text-caption flex flex-col gap-1.5">
                        <p className="font-bold text-foreground">1. Fake UPI Screenshot Simulation</p>
                        <p className="text-foreground-secondary">
                            Scammers use spoofed mobile apps that generate realistic fake &quot;Payment Successful&quot; screens. <strong>Defense:</strong> Check your own bank account balance or wait for your bank&apos;s confirmation SMS before releasing merchandise.
                        </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border text-caption flex flex-col gap-1.5">
                        <p className="font-bold text-foreground">2. &quot;Scan QR Code to Receive Money&quot; Trap</p>
                        <p className="text-foreground-secondary">
                            Fraudulent buyers send a QR code claiming it will transfer funds into your wallet once scanned. <strong>Defense:</strong> Entering a UPI PIN or scanning a code ONLY authorizes an outgoing payment from your bank.
                        </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border text-caption flex flex-col gap-1.5">
                        <p className="font-bold text-foreground">3. Advance Courier / Booking Fee Demand</p>
                        <p className="text-foreground-secondary">
                            An out-of-town seller offers an unrealistically cheap device and demands an advance courier fee via UPI. Once paid, the seller vanishes. <strong>Defense:</strong> Always transact locally in person.
                        </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border text-caption flex flex-col gap-1.5">
                        <p className="font-bold text-foreground">4. Overpayment / Reversal Scam</p>
                        <p className="text-foreground-secondary">
                            A scammer claims they accidentally sent extra money and asks you to immediately &quot;refund&quot; the difference before the original fraudulent transfer bounces. <strong>Defense:</strong> Verify all credits with your bank branch directly.
                        </p>
                    </div>
                </div>
            </section>

            {/* Safe Meetup & Physical Testing Checklist */}
            <section className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <MapPin className="h-[18px] w-[18px] text-primary" />
                    </div>
                    <h3 className="text-h3 font-bold text-foreground">Physical Meetup &amp; Testing Checklist</h3>
                </div>

                <div className="flex flex-col gap-3 text-caption text-foreground-secondary">
                    <div className="flex items-start gap-2.5">
                        <CheckCircle className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <div>
                            <strong className="text-foreground">Select a Public, Busy Location:</strong> Arrange to meet during daytime in well-lit, populated areas (shopping centers, popular cafes, metro stations, or local mobile repair markets).
                        </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <div>
                            <strong className="text-foreground">Bring Diagnostic Tools or a Neutral Technician:</strong> If buying delicate components (iPhone OLED screen, battery, logic board), meet near a trusted repair shop to plug in and test touch sensitivity, color uniformity, charging draw, and cameras.
                        </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <div>
                            <strong className="text-foreground">Inspect Device Security &amp; Accounts:</strong> For used phones/laptops, ensure the previous owner has completely logged out of Apple iCloud, Google FRP, and Samsung accounts, and performed a factory reset in your presence.
                        </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <div>
                            <strong className="text-foreground">Trust Your Instincts:</strong> If a deal feels too good to be true, the seller appears evasive, or pressures you to complete payment in haste, walk away immediately.
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
