"use client";
import { CheckCircle2, CircuitBoard, XCircle } from "@esparex/ui";
import { prepareDescription } from './prepareDescription';
import { renderDescriptionAttributes } from './RenderDescriptionAttributes';
import { type ListingDescriptionTabProps } from './listingDescriptionTabTypes';

export function ListingDescriptionTab(props: ListingDescriptionTabProps) {
    const prepareDescriptionState = prepareDescription(props);
    const {
        ad, description, id, ariaLabelledBy, isService, isSparePart, hasAttributes, resolvedSpareParts,
        sparePartsCount,
    } = prepareDescriptionState;

    return (
        <div
            role="tabpanel"
            id={id}
            aria-labelledby={ariaLabelledBy}
            tabIndex={0}
            className="space-y-5 pt-3.5 sm:pt-4 focus-visible:outline-none"
        >
            {/* Specifications & Highlights Grid */}
            {hasAttributes && (
                renderDescriptionAttributes(prepareDescriptionState)
            )}

            {/* Working Spare Parts Highlights (for Classified Ads) */}
            {!isService && !isSparePart && sparePartsCount > 0 && (
                <div className="space-y-2.5 pb-3 border-b border-border/60">
                    <div className="flex items-center justify-between">
                        <h3 className="text-caption sm:text-small font-bold flex items-center gap-1.5 text-foreground uppercase tracking-wider">
                            <CircuitBoard className="h-4 w-4 text-primary" />
                            Working Spare Parts Included
                        </h3>
                        <span className="text-tiny font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                            {sparePartsCount} Verified
                        </span>
                    </div>
                    {resolvedSpareParts.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {resolvedSpareParts.map((part) => (
                                <span
                                    key={part.id}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-caption font-semibold text-foreground shadow-sm"
                                >
                                    <span className="size-2 rounded-full bg-primary" />
                                    {part.name}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-caption text-muted-foreground">
                            {sparePartsCount} working component{sparePartsCount === 1 ? "" : "s"} cataloged with this device. View the Working Spare Parts tab for full details.
                        </p>
                    )}
                </div>
            )}

            {/* What's Included Card for Services */}
            {!!ad.included && (
                <div className="space-y-2">
                    <h3 className="text-caption font-bold flex items-center gap-1.5 text-primary uppercase tracking-wider">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        What&apos;s Included in Service
                    </h3>
                    <div className="text-body text-foreground leading-relaxed bg-primary/5 dark:bg-primary/10 p-3.5 rounded-xl border border-primary/20 whitespace-pre-wrap">
                        {String(ad.included)}
                    </div>
                </div>
            )}

            {/* What's Excluded Card for Services */}
            {!!ad.excluded && (
                <div className="space-y-2">
                    <h3 className="text-caption font-bold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider">
                        <XCircle className="h-4 w-4 text-muted-foreground/70" />
                        What&apos;s Excluded
                    </h3>
                    <div className="text-body text-muted-foreground leading-relaxed bg-muted/50 p-3.5 rounded-xl border border-border/60 whitespace-pre-wrap">
                        {String(ad.excluded)}
                    </div>
                </div>
            )}

            {/* Main Description */}
            <div>
                <h3 className="text-caption font-bold text-foreground-subtle uppercase tracking-wider mb-2">Full Details</h3>
                {description ? (
                    <div className="text-foreground-secondary whitespace-pre-wrap leading-relaxed text-body font-normal break-words">
                        {description}
                    </div>
                ) : (
                    <p className="text-muted-foreground italic text-body">
                        No description provided.
                    </p>
                )}
            </div>
        </div>
    );
}
