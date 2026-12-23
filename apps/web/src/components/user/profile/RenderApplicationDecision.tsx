import { asOptionalString } from "@esparex/shared";
import { Button, Edit2, XCircle } from "@esparex/ui";
import { useApplicationStatus } from './useApplicationStatus';
import { StatusCard } from './ApplicationStatusCard';

export function renderApplicationDecision(applicationStatusState: NonNullable<ReturnType<typeof useApplicationStatus>>) {
    const { businessData, onEditApplication, navigateToBusinessTab, businessLabel, category } = applicationStatusState;
    if (!businessData) return null;
    const reason = asOptionalString(businessData.rejectionReason);
    return (
        <div className="max-w-2xl space-y-2.5">
            <StatusCard
                Icon={XCircle}
                iconBgClass="bg-destructive/10 text-destructive"
                badge={{ label: "Action Required", className: "bg-destructive/10 text-destructive border-destructive/20" }}
                subtitle="Registration requires updates before approval"
                businessName={businessLabel}
                businessCategory={category}
                actions={
                    <>
                        {navigateToBusinessTab && (
                            <Button
                                type="button"
                                onClick={navigateToBusinessTab}
                                variant="outline"
                                size="sm"
                                className="min-h-11 px-2.5 rounded-xl border-border text-caption font-semibold whitespace-nowrap"
                            >
                                Manage Profile
                            </Button>
                        )}
                        <Button
                            type="button"
                            onClick={onEditApplication}
                            size="sm"
                            disabled={!onEditApplication}
                            className="min-h-11 px-3 rounded-xl shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-caption gap-1.5 whitespace-nowrap"
                        >
                            <Edit2 className="size-[theme(spacing[3.5])]" />
                            Edit & Resubmit
                        </Button>
                    </>
                }
            >
                {reason && (
                    <p className="whitespace-pre-line break-words rounded-xl bg-destructive/5 p-3 text-body text-foreground-secondary">
                        <strong className="text-foreground">Reason for rejection</strong>{" "}{reason}
                    </p>
                )}
            </StatusCard>
        </div>
    );
}
