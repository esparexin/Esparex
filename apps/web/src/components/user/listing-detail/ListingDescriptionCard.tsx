"use client";
import { cn } from "@/lib/utils";
import { ListingRelatedBusinessesSection } from "./ListingRelatedBusinessesSection";
import { ListingDescriptionTab } from "./ListingDescriptionTab";
import { ListingWorkingSparePartsTab } from "./ListingWorkingSparePartsTab";
import { useListingDescriptionCardModel, TAB_LABELS } from './useListingDescriptionCardModel';

export { TAB_KEYS, SERVICE_TAB_KEYS, SPARE_PART_TAB_KEYS } from './useListingDescriptionCardModel';
export function ListingDescriptionCard(...args: Parameters<typeof useListingDescriptionCardModel>) {
    const listingDescriptionCardModelState = useListingDescriptionCardModel(...args);
    const {
        ad, navigateTo, tabKeys, activeTab, sectionRef, description, sparePartItems, sparePartsCount,
        handleTabSelect, handleTabKeyDown,
    } = listingDescriptionCardModelState;

    return (
        <section ref={sectionRef} className="md:space-y-4 md:pt-4 pb-3 sm:pb-4 border-b border-border/80">
            {/* Accessible Tab Controls — rendered only for the active listing type's tab set */}
            <div
                role="tablist"
                aria-label="Listing content sections"
                className="flex items-center gap-1.5 border-b border-border pb-px overflow-x-auto scrollbar-hide"
            >
                {tabKeys.map((tabKey) => {
                    const isActive = activeTab === tabKey;
                    const showBadge = tabKey === "spare-parts" && sparePartsCount > 0;
                    return (
                        <button
                            key={tabKey}
                            type="button"
                            role="tab"
                            id={`tab-${tabKey}`}
                            aria-controls={`tabpanel-${tabKey}`}
                            aria-selected={isActive}
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => handleTabSelect(tabKey)}
                            onKeyDown={(e) => handleTabKeyDown(e, tabKey)}
                            className={cn(
                                "inline-flex items-center gap-2 min-h-11 px-2 md:px-3.5 py-2.5 text-small font-semibold rounded-t-xl transition-all border-b-2 -mb-px whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                                isActive
                                    ? "border-primary text-link-dark font-bold bg-primary/10"
                                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                            )}
                        >
                            <span>{TAB_LABELS[tabKey]}</span>
                            {showBadge && (
                                <span className={cn(
                                    "rounded-full px-2 py-0.5 text-tiny font-bold",
                                    isActive ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                                )}>
                                    {sparePartsCount}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tab 1 Panel: Repair Shops (Ad only) */}
            {activeTab === "repair-shops" && (
                <div
                    role="tabpanel"
                    id="tabpanel-repair-shops"
                    aria-labelledby="tab-repair-shops"
                    tabIndex={0}
                    className="pt-3.5 sm:pt-4 focus-visible:outline-none"
                >
                    <ListingRelatedBusinessesSection
                        ad={ad}
                        navigateTo={navigateTo || (() => {})}
                        variant="default"
                    />
                </div>
            )}

            {/* Tab Panel: About This Service (Service only) */}
            {activeTab === "about-service" && (
                <ListingDescriptionTab
                    ad={ad}
                    description={description}
                    id="tabpanel-about-service"
                    ariaLabelledBy="tab-about-service"
                />
            )}

            {/* Tab Panel: Other Service Centers (Service only) */}
            {activeTab === "service-centers" && (
                <div
                    role="tabpanel"
                    id="tabpanel-service-centers"
                    aria-labelledby="tab-service-centers"
                    tabIndex={0}
                    className="pt-3.5 sm:pt-4 focus-visible:outline-none"
                >
                    <ListingRelatedBusinessesSection
                        ad={ad}
                        navigateTo={navigateTo || (() => {})}
                        variant="default"
                    />
                </div>
            )}

            {/* Tab Panel: Part Details (Spare Part only) */}
            {activeTab === "part-details" && (
                <ListingDescriptionTab
                    ad={ad}
                    description={description}
                    id="tabpanel-part-details"
                    ariaLabelledBy="tab-part-details"
                />
            )}

            {/* Tab Panel: Description (Ad and Spare Part listings) */}
            {activeTab === "description" && (
                <ListingDescriptionTab
                    ad={ad}
                    description={description}
                    id="tabpanel-description"
                    ariaLabelledBy="tab-description"
                />
            )}

            {/* Tab Panel: Working Spare Parts (Ad only) */}
            {activeTab === "spare-parts" && (
                <ListingWorkingSparePartsTab ad={ad} sparePartItems={sparePartItems} />
            )}
        </section>
    );
}
