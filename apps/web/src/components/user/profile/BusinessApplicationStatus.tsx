import { Button, AlertTriangle } from "@esparex/ui";
import { useApplicationStatus } from './useApplicationStatus';
import { renderApplicationReview } from './RenderApplicationReview';
import { renderApplicationDecision } from './RenderApplicationDecision';
import { StatusCard } from './ApplicationStatusCard';
import { type BusinessApplicationStatusProps } from './businessApplicationStatusTypes';

export function BusinessApplicationStatus(props: BusinessApplicationStatusProps) {
    const applicationStatusState = useApplicationStatus(props);
    const { businessData, status, businessLabel, category } = applicationStatusState;

    if (businessData && status === "pending") {
        return (
            renderApplicationReview(applicationStatusState)
        );
    }

    if (businessData && status === "rejected") {
        return (
            renderApplicationDecision(applicationStatusState)
        );
    }

    if (businessData && status === "suspended") {
        return (
            <div className="max-w-2xl space-y-2.5">
                <StatusCard
                    Icon={AlertTriangle}
                    iconBgClass="bg-warning/10 text-warning-dark dark:text-warning"
                    badge={{ label: "Suspended", className: "bg-warning/10 text-warning-dark dark:text-warning border-warning/30" }}
                    subtitle="Operations have been temporarily halted"
                    businessName={businessLabel}
                    businessCategory={category}
                    actions={
                        <Button
                            type="button"
                            onClick={() => { window.location.href = '/contact'; }}
                            size="sm"
                            className="h-8 px-3.5 rounded-xl shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-caption whitespace-nowrap"
                        >
                            Contact Support
                        </Button>
                    }
                >
                    <div className="p-2.5 rounded-xl border border-border/70 bg-muted/40 text-tiny text-foreground-secondary">
                        Your public profile is hidden. Please contact support to restore your account.
                    </div>
                </StatusCard>
            </div>
        );
    }

    return null;
}
