import type { UserListing } from "@/lib/api/user/listings";
import { getConditionBadge } from "../ad-card/shared";

export function renderDescriptionAttributes(ad: UserListing) {
    const service = ad.listingType === "service";
    const types = service ? ad.serviceTypes?.map(type => type.name).filter(Boolean) : undefined;
    const facts = [
        { label: "Service mode", value: service && ad.onsiteService !== undefined
            ? (ad.onsiteService ? "Doorstep Service" : "In-Shop Only") : undefined },
        { label: "Turnaround time", value: service && ad.turnaroundTime },
        { label: "Model", value: !service && ad.modelName },
        { label: "Brand", value: !service && ad.brandName },
        { label: "Power", value: !service && getConditionBadge(ad.deviceCondition) },
        { label: "Warranty", value: ad.warranty },
        { label: "Service types", value: types?.join(", ") },
    ].filter(fact => fact.value);

    if (!facts.length) return null;
    return (
        <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/60 p-3">
            {facts.map(({ label, value }) => (
                <div key={label} className="min-w-0 last:odd:col-span-full">
                    <dt className="text-caption text-foreground-secondary">{label}</dt>
                    <dd className="mt-1 text-body font-semibold text-foreground [overflow-wrap:anywhere]">{value}</dd>
                </div>
            ))}
        </dl>
    );
}
