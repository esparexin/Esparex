import { Mail, MapPin, Phone } from "@esparex/ui";
import { LEGAL_COMPANY_LOCATION, LEGAL_SUPPORT_EMAIL, LEGAL_BUSINESS_EMAIL, LEGAL_SUPPORT_PHONE } from "@/lib/legal";

export function ContactChannels() {
    return (
        <>
            <div className="divide-y divide-border border-y border-border">
                {[
                    { icon: Mail, label: "Customer Support", value: LEGAL_SUPPORT_EMAIL, href: `mailto:${LEGAL_SUPPORT_EMAIL}`,
                        accessible: `Email customer support at ${LEGAL_SUPPORT_EMAIL}` },
                    { icon: Phone, label: "Phone Helpline", value: LEGAL_SUPPORT_PHONE, href: `tel:${LEGAL_SUPPORT_PHONE.replace(/\s+/g, '')}`,
                        accessible: `Call helpline at ${LEGAL_SUPPORT_PHONE}` },
                    { icon: MapPin, label: "Registered Office", value: LEGAL_COMPANY_LOCATION },
                ].map(({ icon: Icon, label, value, href, accessible }) => {
                    const content = (
                        <>
                            <Icon aria-hidden="true" className="size-5 shrink-0 text-foreground-secondary" />
                            <span className="min-w-0">
                                <span className="block text-small text-foreground-secondary">{label}</span>
                                <span className="block break-words text-body-lg font-semibold">{value}</span>
                            </span>
                        </>
                    );
                    const row = "flex items-center gap-4 py-4";
                    return href ? (
                        <a key={label} href={href} aria-label={accessible}
                            className={`${row} hover:text-primary focus-visible:ring-2 focus-visible:ring-primary`}>{content}</a>
                    ) : <div key={label} className={row}>{content}</div>;
                })}
            </div>

            {/* Business & Partnerships */}
            <div className="space-y-2">
                <h2 className="text-h3 font-bold text-foreground">B2B Wholesale &amp; Partnerships</h2>
                <p className="text-body text-foreground-secondary leading-relaxed">
                    Are you an electronic component importer, spare parts wholesaler, or multi-location repair chain? Partner with Esparex to list verified bulk inventory and access thousands of technicians across India.
                </p>
                <p className="text-body text-foreground-secondary">
                    Reach our business operations team directly at:{" "}
                    <a href={`mailto:${LEGAL_BUSINESS_EMAIL}`} className="inline-flex min-h-11 items-center break-all text-primary hover:underline font-semibold">
                        {LEGAL_BUSINESS_EMAIL}
                    </a>
                </p>
            </div>
        </>
    );
}
