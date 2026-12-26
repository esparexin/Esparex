import { useFormContext } from "react-hook-form";
import type { StepData } from "./types";
import { TEXT_LIMITS } from "@esparex/contracts";
import { Button, Field, Loader2, Target, Textarea } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { type StepAddressProps, asOptionalString } from './addressDetection';
import { useAddressFields } from './useAddressFields';
import { CompactReadonlyField } from './CompactReadonlyField';

export { applyDetectedCurrentLocation } from './addressDetection';
export function StepAddress(props: StepAddressProps) {
    const { register } = useFormContext<StepData>();
    const address = register("address");
    const addressFieldsState = useAddressFields(props);
    const {
        formData, isDetectingLocation, detectFeedback, addressRef,
        hasCurrentLocation, currentLocationError, sourceLabel, handleDetectCurrentLocation,
    } = addressFieldsState;

    return (
        <div className="space-y-3.5">
            <div className="grid gap-3 md:grid-cols-2">
                <CompactReadonlyField
                    id="reg-contact-number"
                    label="Business contact"
                    value={formData.mobile}
                    error={formData.errors?.mobile}
                    badge={(
                        <span className="rounded-full bg-success/10 px-2 py-0.5 text-tiny font-medium text-success-dark dark:text-success">
                            Verified
                        </span>
                    )}
                />

                <CompactReadonlyField
                    id="reg-detected-location"
                    label="Detected location"
                    value={asOptionalString(formData.currentLocationDisplay)}
                    placeholder="No location detected yet"
                    error={currentLocationError}
                    badge={
                        hasCurrentLocation ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-tiny font-medium text-link-dark">
                                {sourceLabel || "GPS"} Recorded
                            </span>
                        ) : (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-tiny font-medium text-foreground-subtle">
                                Required
                            </span>
                        )
                    }
                    fieldAction={(
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleDetectCurrentLocation}
                            disabled={isDetectingLocation}
                            size="icon"
                            aria-label={isDetectingLocation ? "Detecting current location" : "Use current location"}
                            title={isDetectingLocation ? "Detecting current location" : "Use current location"}
                            className="h-11 w-11 rounded-xl border-border bg-card text-foreground hover:bg-muted"
                        >
                            {isDetectingLocation ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Target className="h-4 w-4" />
                            )}
                        </Button>
                    )}
                >
                    {detectFeedback ? (
                        <p className="text-tiny font-medium text-destructive">{detectFeedback}</p>
                    ) : null}
                </CompactReadonlyField>

                {asOptionalString(formData.currentLocationPincode) ? (
                    <CompactReadonlyField
                        id="reg-detected-pincode"
                        label="Detected pincode"
                        value={asOptionalString(formData.currentLocationPincode)}
                        placeholder="—"
                        helperText="Auto-detected from GPS"
                        error={formData.errors?.currentLocationPincode}
                        badge={(
                            <span className="rounded-full bg-success/10 px-2 py-0.5 text-tiny font-medium text-success-dark dark:text-success">
                                Auto-filled
                            </span>
                        )}
                    />
                ) : null}
            </div>

            {hasCurrentLocation ? (
                <div className="space-y-1.5">
                    <Field id="reg-full-address"
                        label="Full address"
                        labelClassName="text-body font-semibold text-foreground-secondary"
                        required
                        error={formData.errors?.address}
                        headerExtra={
                            <span className={cn("shrink-0 text-tiny font-normal tabular-nums", formData.address.length >= TEXT_LIMITS.ADDRESS.MAX ? "text-destructive" : "text-foreground-subtle")}>
                                {formData.address.length}/{TEXT_LIMITS.ADDRESS.MAX}
                            </span>
                        }
                        className="space-y-1.5"
                    >
                        <Textarea
                            {...address}
                            ref={node => {
                                address.ref(node);
                                addressRef.current = node;
                            }}
                            placeholder="e.g. Shop 4, MG Road, Near Old Bus Stand, Guntur, Andhra Pradesh 522413"
                            maxLength={TEXT_LIMITS.ADDRESS.MAX}
                            className="min-h-[84px] sm:min-h-[92px] rounded-xl text-body-lg md:text-body font-normal leading-relaxed placeholder:text-foreground-subtle border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary resize-none p-3"
                            aria-invalid={Boolean(formData.errors?.address)}
                        />
                    </Field>
                    <p className="text-caption text-foreground-subtle">
                        Include shop/building number, street, landmark, and mandatory 6-digit pincode (e.g. 522413).
                    </p>
                </div>
            ) : null}
        </div>
    );
}
