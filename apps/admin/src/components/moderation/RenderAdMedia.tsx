"use client";
import { MODERATION_STATUS_BADGES, MODERATION_STATUS_LABELS } from "./moderationStatus";
import { getListingPriceSummary } from "./listingPresentation";
import { formatAppDateTime } from "@esparex/shared";
import { prepareModerationDetail, IMAGE_FALLBACK } from './prepareModerationDetail';

export function renderAdMedia(prepareModerationDetailState: NonNullable<ReturnType<typeof prepareModerationDetail>>) {
    const { ad, loading, effectiveListingType, presentation, attribute } = prepareModerationDetailState;
    if (!ad) return null;
    return (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <div className="space-y-3 xl:col-span-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-[60vh] overflow-y-auto pr-1">
                    {(ad.images.length > 0 ? ad.images : [IMAGE_FALLBACK]).map((image, index) => (
                        <div key={`${ad.id}:${index}`} className="relative h-48 w-full flex-shrink-0 overflow-hidden rounded-lg border border-border">
                            <img
                                src={image}
                                alt={`${ad.title} ${index + 1}`}
                                loading="lazy"
                                className="h-full w-full object-cover"
                                onError={(e) => {
                                    const target = e.currentTarget;
                                    if (target.src !== IMAGE_FALLBACK) {
                                        target.src = IMAGE_FALLBACK;
                                    }
                                }}
                            />
                            {loading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4 xl:col-span-2">
                {(() => {
                    const badgeClass = MODERATION_STATUS_BADGES[ad.status];
                    return (
                        <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-caption font-semibold ${badgeClass || "border-border bg-muted text-foreground-secondary"}`}
                        >
                            {MODERATION_STATUS_LABELS[ad.status] || ad.status}
                        </span>
                    );
                })()}
                <div className="text-h2 font-bold text-foreground">
                    {getListingPriceSummary(ad)}
                </div>
                <div className="text-caption text-foreground-secondary">{formatAppDateTime(ad.createdAt)}</div>
                <div className="text-tiny text-foreground-subtle mt-1">
                    Modified: {ad.updatedAt ? formatAppDateTime(ad.updatedAt) : "N/A"}
                    {ad.isDeleted && (
                        <span className="ml-2 inline-flex items-center gap-1 text-destructive font-bold bg-destructive/10 px-1 py-0.5 rounded border border-destructive/20 uppercase text-tiny">
                            Deleted
                        </span>
                    )}
                </div>
                <div className="space-y-1 text-body text-foreground-secondary">
                    <div>
                        <span className="font-semibold">Approved at:</span>{" "}
                        {ad.approvedAt ? formatAppDateTime(ad.approvedAt) : "-"}
                    </div>
                    <div>
                        <span className="font-semibold">Expires at:</span>{" "}
                        {ad.expiresAt ? formatAppDateTime(ad.expiresAt) : "-"}
                    </div>
                    <div>
                        <span className="font-semibold">Days remaining:</span>{" "}
                        {typeof ad.daysRemaining === "number"
                            ? ad.daysRemaining >= 0
                                ? ad.daysRemaining
                                : "Expired"
                            : "-"}
                    </div>
                    <div>
                        <span className="font-semibold">Category:</span> {ad.categoryName || "-"}
                    </div>
                    <div>
                        <span className="font-semibold">Brand:</span> {ad.brandName || "-"}
                    </div>
                    <div>
                        <span className="font-semibold">Model:</span> {ad.modelName || "-"}
                    </div>
                    <div>
                        <span className="font-semibold">{attribute?.label || presentation.attributeHeader}:</span>{" "}
                        {attribute?.value || "Not specified"}
                    </div>
                    {effectiveListingType === "service" && (<>
                        <div>
                            <span className="font-semibold">Turnaround:</span> {ad.turnaroundTime || "-"}
                        </div>
                        <div>
                            <span className="font-semibold">Onsite:</span>{" "}
                            {typeof ad.onsiteService === "boolean" ? (ad.onsiteService ? "Yes" : "No") : "-"}
                        </div>
                        {ad.warranty && (
                            <div>
                                <span className="font-semibold">Warranty:</span> {ad.warranty}
                            </div>
                        )}
                    </>)}
                    {effectiveListingType === "spare_part" && (<>
                        <div>
                            <span className="font-semibold">Stock:</span> {typeof ad.stock === "number" ? ad.stock : "-"}
                        </div>
                        {ad.deviceType && (
                            <div>
                                <span className="font-semibold">Device Type:</span> {ad.deviceType}
                            </div>
                        )}
                    </>)}
                    <div>
                        <span className="font-semibold">Risk score:</span> {ad.riskScore ?? "Not scored"}
                    </div>
                </div>
            </div>
        </div>
    );
}
