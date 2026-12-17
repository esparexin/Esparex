"use client";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@esparex/ui";
import { Crown, AlertCircle } from "@esparex/ui";
import { usePlanPurchase } from './usePlanPurchase';
import { renderPurchaseDetails } from './RenderPurchaseDetails';
import { type PlanPurchaseDialogProps } from './planPurchaseDialogSupport';

export function PlanPurchaseDialog(props: PlanPurchaseDialogProps) {
    const planPurchaseState = usePlanPurchase(props);
    if (!planPurchaseState) return null;
    const { open, onOpenChange, isProcessing, handleConfirm } = planPurchaseState;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                        <div className="p-2 bg-warning/20 rounded-lg">
                            <Crown className="h-5 w-5 text-warning-dark dark:text-warning" />
                        </div>
                        Confirm Purchase
                    </DialogTitle>
                    <DialogDescription>
                        You&apos;re about to purchase this plan
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    {renderPurchaseDetails(planPurchaseState)}
                    <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-start gap-2.5">
                        <AlertCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <div className="space-y-1">
                            <p className="text-caption font-medium text-link-dark leading-relaxed">
                                🔒 <strong>Instant Activation</strong> — Your plan credits will be activated immediately upon payment confirmation.
                            </p>
                            <p className="text-tiny text-muted-foreground">
                                💳 <strong>Supported Payment Methods:</strong> UPI, Indian Domestic Debit/Credit Cards (RuPay, Visa, MasterCard), Netbanking. <em>(International cards are not supported)</em>
                            </p>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                        Cancel
                    </Button>
                    <Button
                        className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl h-11 font-bold px-8 shadow-lg active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        onClick={handleConfirm}
                        disabled={isProcessing}
                    >
                        {isProcessing ? "Processing..." : "Confirm & Pay"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
