import { AlertTriangle } from "@esparex/ui";

export function AdPendingStatusCard() {
    return (
        <div className="border border-warning/30 bg-warning/10 rounded-2xl p-4">
            <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-warning/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle className="h-4 w-4 text-warning-dark dark:text-warning" />
                </div>
                <div>
                    <p className="text-body font-bold text-warning-dark dark:text-warning">Pending Approval</p>
                    <p className="mt-0.5 text-caption text-warning-dark dark:text-warning leading-relaxed">
                        Your ad is under review and will become visible once approved by admin.
                    </p>
                </div>
            </div>
        </div>
    );
}
