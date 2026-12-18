"use client";
import { Checkbox, Label } from "@esparex/ui";
import { Card, CardContent } from "@esparex/ui";
import { Separator } from "@esparex/ui";
import { PlanFeatureList } from "@/components/user/profile/PlanFeatureList";
import { PlanCheckoutGstSection } from "./PlanCheckoutGstSection";
import { usePlanPurchase } from './usePlanPurchase';

export function renderPurchaseDetails(planPurchaseState: NonNullable<ReturnType<typeof usePlanPurchase>>) {
    const {
        formatCurrency, wantsGst, setWantsGst, gstin, setGstin, sendEmailReceipt, setSendEmailReceipt,
        plan, isGstValid, taxResult,
    } = planPurchaseState;
    return (
        <Card className="bg-muted/50 border-border">
            <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="font-semibold text-foreground">{plan.name}</p>
                        <p className="text-caption text-muted-foreground">{plan.type}</p>
                    </div>
                    <span className={`text-tiny font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${taxResult.invoiceType === 'TAX_INVOICE' ? 'bg-success/10 text-foreground' : 'bg-muted text-foreground-secondary'}`}>
                        {taxResult.invoiceType === 'TAX_INVOICE' ? 'B2B Tax Invoice' : 'Bill of Supply'}
                    </span>
                </div>
                <Separator />
                <div>
                    <p className="text-caption text-muted-foreground mb-2">Features:</p>
                    <PlanFeatureList features={plan.features} className="space-y-1" />
                </div>

                {/* Send PDF Receipt via Email Toggle */}
                <div className="flex items-center gap-2 pt-1">
                    <Checkbox
                        id="checkout-send-email"
                        checked={sendEmailReceipt}
                        onCheckedChange={(checked) => setSendEmailReceipt(Boolean(checked))}
                    />
                    <Label htmlFor="checkout-send-email" className="text-caption font-medium text-foreground cursor-pointer">
                        Send PDF Invoice receipt to my email (if configured)
                    </Label>
                </div>

                <Separator />

                {/* B2B GST Tax Credit Accordion */}
                <PlanCheckoutGstSection
                    wantsGst={wantsGst}
                    onWantsGstChange={setWantsGst}
                    gstin={gstin}
                    onGstinChange={setGstin}
                    isGstValid={isGstValid}
                />

                <Separator />

                {/* Pricing & Tax Breakdown */}
                <div className="space-y-1 text-caption">
                    <div className="flex items-center justify-between text-foreground-secondary">
                        <span>Subtotal:</span>
                        <span>{formatCurrency(taxResult.subtotalAmount)}</span>
                    </div>

                    {taxResult.taxBreakup?.cgstAmount !== undefined && (
                        <>
                            <div className="flex items-center justify-between text-foreground-subtle text-caption">
                                <span>CGST (9%):</span>
                                <span>{formatCurrency(taxResult.taxBreakup.cgstAmount)}</span>
                            </div>
                            <div className="flex items-center justify-between text-foreground-subtle text-caption">
                                <span>SGST (9%):</span>
                                <span>{formatCurrency(taxResult.taxBreakup.sgstAmount!)}</span>
                            </div>
                        </>
                    )}

                    {taxResult.taxBreakup?.igstAmount !== undefined && (
                        <div className="flex items-center justify-between text-foreground-subtle text-caption">
                            <span>IGST (18%):</span>
                            <span>{formatCurrency(taxResult.taxBreakup.igstAmount)}</span>
                        </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-border">
                        <span className="font-bold text-body text-foreground">Total Payable:</span>
                        <span className="text-h3 font-bold text-primary">
                            {formatCurrency(taxResult.totalAmount)}
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
