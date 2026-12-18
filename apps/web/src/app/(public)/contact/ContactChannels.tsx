import { Mail, MapPin, Phone } from "@esparex/ui";
import { LEGAL_COMPANY_LOCATION, LEGAL_SUPPORT_EMAIL, LEGAL_BUSINESS_EMAIL, LEGAL_SUPPORT_PHONE } from "@/lib/legal";

export function ContactChannels() {
    return (
        <>
            {/* Contact Cards Grid */}
            <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-[240px]">
                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-card border border-border shadow-sm min-h-[72px]">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0" aria-hidden="true">
                        <Mail className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <p className="text-tiny font-bold text-foreground-subtle uppercase tracking-wider">Customer Support</p>
                        <a
                            href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
                            aria-label={`Email customer support at ${LEGAL_SUPPORT_EMAIL}`}
                            className="text-caption font-semibold text-foreground hover:text-primary transition-colors block mt-0.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none rounded-sm"
                        >
                            {LEGAL_SUPPORT_EMAIL}
                        </a>
                    </div>
                </div>

                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-card border border-border shadow-sm min-h-[72px]">
                    <div className="h-10 w-10 rounded-xl bg-success/10 flex items-center justify-center shrink-0" aria-hidden="true">
                        <Phone className="h-5 w-5 text-success" />
                    </div>
                    <div>
                        <p className="text-tiny font-bold text-foreground-subtle uppercase tracking-wider">Phone Helpline</p>
                        <a
                            href={`tel:${LEGAL_SUPPORT_PHONE.replace(/\s+/g, '')}`}
                            aria-label={`Call helpline at ${LEGAL_SUPPORT_PHONE}`}
                            className="text-caption font-semibold text-foreground hover:text-primary transition-colors block mt-0.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none rounded-sm"
                        >
                            {LEGAL_SUPPORT_PHONE}
                        </a>
                    </div>
                </div>

                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-card border border-border shadow-sm min-h-[72px]">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0" aria-hidden="true">
                        <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <p className="text-tiny font-bold text-foreground-subtle uppercase tracking-wider">Registered Office</p>
                        <p className="text-caption font-semibold text-foreground mt-0.5">{LEGAL_COMPANY_LOCATION}</p>
                    </div>
                </div>
            </div>

            {/* Business & Partnerships */}
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-3">
                <h2 className="text-h3 font-bold text-foreground">B2B Wholesale &amp; Partnerships</h2>
                <p className="text-caption text-foreground-secondary leading-relaxed">
                    Are you an electronic component importer, spare parts wholesaler, or multi-location repair chain? Partner with Esparex to list verified bulk inventory and access thousands of technicians across India.
                </p>
                <p className="text-caption text-foreground-secondary">
                    Reach our business operations team directly at:{" "}
                    <a href={`mailto:${LEGAL_BUSINESS_EMAIL}`} className="text-primary hover:underline font-semibold">
                        {LEGAL_BUSINESS_EMAIL}
                    </a>
                </p>
            </div>
        </>
    );
}
