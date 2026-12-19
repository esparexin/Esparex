"use client";
import { Bell, Button, Calendar, ExternalLink, ImageOff, MapPin, Pagination } from "@esparex/ui";
import { formatDate, getListingPricePresentation } from "@/lib/formatters";
import { type SmartAlertMatchesSectionProps } from './smartAlertMatchesSectionTypes';

export function renderAlertMatches(props: SmartAlertMatchesSectionProps) {
    const { matchesData, onPageChange, onNavigateToAd } = props;
    if (!matchesData) return null;
    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border overflow-hidden">
                {matchesData.matches.map((match) => {
                    const ad = match.ad;
                    const isSold = ad?.status === "sold";
                    const isUnavailable = !ad || ad.status === "inactive" || ad.status === "removed" || ad.status === "deleted";
                    const targetUrl = match.actionUrl || (match.adId ? `/ads/${match.adId}` : "#");

                    return (
                        <div
                            key={match.id}
                            className="p-3.5 sm:p-4 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row gap-3 sm:items-center justify-between"
                        >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden bg-muted/60 shrink-0 border border-border/60 flex items-center justify-center">
                                    {ad?.images?.[0] ? (
                                        <img
                                            src={ad.images[0]}
                                            alt={ad.title}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <ImageOff className="h-6 w-6 text-foreground-subtle" />
                                    )}
                                </div>

                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-tiny font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                                            <Bell className="size-[theme(spacing[2.5])]" />
                                            {match.alertName}
                                        </span>
                                        {isSold ? (
                                            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-tiny font-semibold bg-warning/10 text-foreground border border-warning/30 shrink-0">
                                                Sold
                                            </span>
                                        ) : isUnavailable ? (
                                            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-tiny font-semibold bg-muted text-foreground-secondary border border-border shrink-0">
                                                Listing Removed
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-tiny font-semibold bg-success/10 text-foreground border border-success/30 shrink-0">
                                                Active
                                            </span>
                                        )}
                                        <span className="text-tiny text-foreground-secondary flex items-center gap-1 ml-auto shrink-0">
                                            <Calendar className="size-[theme(spacing[2.5])]" />
                                            {formatDate(match.deliveredAt)}
                                        </span>
                                    </div>

                                    <h4 className="font-semibold text-foreground text-body truncate">
                                        {ad ? ad.title : "Listing no longer available"}
                                    </h4>

                                    {ad && (
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption font-semibold text-foreground">
                                            <span>{getListingPricePresentation(ad).label}</span>
                                            <span className="text-border hidden sm:inline">•</span>
                                            <span className="text-tiny font-normal text-foreground-secondary flex items-center gap-0.5 truncate">
                                                <MapPin className="h-3 w-3 text-foreground-subtle shrink-0" />
                                                {ad.location?.display || ad.location?.city || "Location on listing"}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {ad && (
                                <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 px-3 text-caption font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 shrink-0 self-start sm:self-center whitespace-nowrap"
                                    onClick={() => onNavigateToAd(targetUrl)}
                                >
                                    View Listing <ExternalLink className="size-[theme(spacing[3.5])]" />
                                </Button>
                            )}
                        </div>
                    );
                })}
            </div>

            <Pagination
                currentPage={matchesData.page}
                totalPages={matchesData.totalPages}
                totalItems={matchesData.total}
                pageSize={4}
                onPageChange={onPageChange}
                itemLabel="matches"
                alwaysShow={false}
            />
        </div>
    );
}
