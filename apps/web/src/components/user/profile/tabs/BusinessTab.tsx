import { Button } from "@esparex/ui";
import { PageSection } from "@/components/layout";
import { Power, RefreshCw } from "@esparex/ui";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import { normalizeBusinessStatus } from "@/lib/status/statusNormalization";
import { canPublishBusiness } from "@/guards/businessGuards";
import { BusinessApplicationStatus } from "../BusinessApplicationStatus";
import { BusinessRegistrationPromo } from "./BusinessRegistrationPromo";
import { BusinessProfileCard } from "./BusinessProfileCard";
import { BusinessOperationsHub } from "./BusinessOperationsHub";
import { BusinessLifecycleDialogs } from "./BusinessLifecycleDialogs";
import { useBusinessTabModel } from './useBusinessTabModel';

export function BusinessTab(...args: Parameters<typeof useBusinessTabModel>) {
    const businessTabModelState = useBusinessTabModel(...args);
    const {
        businessData, isLoading, isFetched, navigateTo, onDeactivate, onReactivate, onClose, onRenew,
        showDeactivateDialog, setShowDeactivateDialog, showCloseDialog, setShowCloseDialog,
        isDeactivating, isClosing, handleConfirmDeactivate, handleConfirmClose,
    } = businessTabModelState;

    if (isLoading && !isFetched) {
        return (
            <div className="space-y-4 animate-pulse">
                <div className="h-48 rounded-3xl bg-muted" />
                <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-20 rounded-2xl bg-muted" />
                    ))}
                </div>
            </div>
        );
    }

    if (!businessData) {
        return (
            <BusinessRegistrationPromo onRegister={() => navigateTo("business-register")} />
        );
    }

    const status = normalizeBusinessStatus(businessData.status, "none");
    const isLive = canPublishBusiness(businessData.status);
    const locationLabel = resolveListingLocationLabel(businessData.location, "full");

    if (status === "pending" || status === "rejected") {
        return (
            <BusinessApplicationStatus
                businessData={businessData}
                onEditApplication={() => navigateTo("business-edit")}
                navigateToBusinessTab={() => navigateTo("business-register")}
            />
        );
    }

    if (businessData) {
        return (
            <div className="w-full space-y-4">
                {/* Visual Business Profile Card */}
                <BusinessProfileCard
                    businessData={businessData}
                    locationLabel={locationLabel}
                    navigateTo={navigateTo}
                    hasDeactivate={Boolean(onDeactivate)}
                    hasClose={Boolean(onClose)}
                    onOpenDeactivate={() => setShowDeactivateDialog(true)}
                    onOpenClose={() => setShowCloseDialog(true)}
                />

                {/* Operations Hub: Services & Spare Parts Cards */}
                <BusinessOperationsHub navigateTo={navigateTo} />

                {/* Account Status / Lifecycle Alerts */}
                {!isLive && (
                    <PageSection variant="bordered" title="Business Account Status" className="bg-card">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-body font-semibold capitalize text-foreground">{status}</p>
                                <p className="text-caption text-foreground-secondary mt-0.5">
                                    {status === "deactivated"
                                        ? "Your business is currently inactive. Re-activate to resume listings and services."
                                        : status === "expired"
                                        ? "Your subscription has lapsed. Renew to restore premium benefits."
                                        : "Your business is currently suspended."}
                                </p>
                            </div>
                            {status === "deactivated" && onReactivate && (
                                <Button onClick={onReactivate} size="sm" className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-caption px-4 cursor-pointer">
                                    <Power className="mr-1.5 size-[theme(spacing[3.5])]" />
                                    Reactivate Now
                                </Button>
                            )}
                            {status === "expired" && onRenew && (
                                <Button onClick={() => onRenew(businessData.id)} size="sm" className="h-9 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-caption px-4 cursor-pointer">
                                    <RefreshCw className="mr-1.5 size-[theme(spacing[3.5])]" />
                                    Renew Subscription
                                </Button>
                            )}
                        </div>
                    </PageSection>
                )}

                {/* Lifecycle Dialogs */}
                <BusinessLifecycleDialogs
                    showDeactivateDialog={showDeactivateDialog}
                    setShowDeactivateDialog={setShowDeactivateDialog}
                    isDeactivating={isDeactivating}
                    onConfirmDeactivate={handleConfirmDeactivate}
                    showCloseDialog={showCloseDialog}
                    setShowCloseDialog={setShowCloseDialog}
                    isClosing={isClosing}
                    onConfirmClose={handleConfirmClose}
                />
            </div>
        );
    }

    return (
        <BusinessRegistrationPromo onRegister={() => navigateTo("business-register")} />
    );
}
