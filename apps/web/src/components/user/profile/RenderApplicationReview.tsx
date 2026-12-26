import { Button, Clock, AlertCircle, Edit2, CheckCircle2, Trash2 } from "@esparex/ui";
import { useApplicationStatus } from './useApplicationStatus';
import { WithdrawModal } from './WithdrawModal';
import { StatusCard, TIMELINE_STEPS } from './ApplicationStatusCard';

export function renderApplicationReview(applicationStatusState: NonNullable<ReturnType<typeof useApplicationStatus>>) {
    const {
        onEditApplication, isWithdrawing, showWithdrawDialog, setShowWithdrawDialog, businessLabel,
        category, confirmWithdraw,
    } = applicationStatusState;
    return (
        <div className="max-w-2xl space-y-2.5">
            <WithdrawModal pending={isWithdrawing} open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog} onConfirm={confirmWithdraw} />
            <StatusCard
                Icon={Clock}
                iconBgClass="bg-warning/10 text-warning"
                badge={{ label: "Under Review", className: "bg-warning/10 text-foreground border-warning/30" }}
                subtitle="Verification is being reviewed by our team"
                businessName={businessLabel}
                businessCategory={category}
                actions={
                    <>
                        <Button
                            type="button"
                            onClick={onEditApplication}
                            variant="outline"
                            size="sm"
                            disabled={!onEditApplication}
                            className="h-8 px-2.5 rounded-xl border-border text-caption font-semibold gap-1.5 whitespace-nowrap"
                        >
                            <Edit2 className="size-[theme(spacing[3.5])]" />
                            Edit Application
                        </Button>
                        <Button
                            type="button"
                            onClick={() => setShowWithdrawDialog(true)}
                            variant="outline"
                            size="sm"
                            disabled={isWithdrawing}
                            className="h-8 px-2.5 rounded-xl border-destructive/30 text-destructive bg-destructive/5 hover:bg-destructive/10 font-semibold text-caption gap-1.5 whitespace-nowrap"
                        >
                            <Trash2 className="size-[theme(spacing[3.5])]" />
                            {isWithdrawing ? "Withdrawing..." : "Withdraw"}
                        </Button>
                    </>
                }
            >
                {/* Horizontal Compact 3-Step Progress */}
                <div className="p-2.5 rounded-xl border border-border/70 bg-muted/30 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {TIMELINE_STEPS.map((step) => {
                        const IconComponent = step.state === "done" ? CheckCircle2 : step.state === "active" ? Clock : AlertCircle;
                        const iconStyle = step.state === "done"
                            ? "bg-success/10 text-success border-success/30"
                            : step.state === "active"
                            ? "bg-warning/10 text-warning border-warning/30 animate-pulse"
                            : "bg-muted text-foreground-subtle border-border";
                        return (
                            <div key={step.title} className="flex items-center gap-2 min-w-0">
                                <div className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${iconStyle}`}>
                                    <IconComponent className="h-3 w-3" />
                                </div>
                                <div className="min-w-0">
                                    <p className={`text-caption text-foreground truncate ${step.state === "active" ? "font-bold" : "font-semibold"}`}>
                                        {step.title}
                                    </p>
                                    <p className="text-tiny text-foreground-subtle truncate">{step.desc}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Single-line Notice Callout */}
                <div className="mt-2 px-3 py-1.5 rounded-xl bg-primary/5 border border-primary/15 flex items-center gap-2 text-tiny text-foreground-secondary">
                    <CheckCircle2 className="size-[theme(spacing[3.5])] text-primary shrink-0" />
                    <span className="truncate">
                        Notification sent on approval. Then you can post services & spare parts immediately.
                    </span>
                </div>
            </StatusCard>
        </div>
    );
}
