"use client";
import { Button, Loader2, FormError } from "@esparex/ui";
import { useRef, useEffect } from "react";
import { scrollToFirstError } from "@/lib/formHelpers";
import { ListingModalLayout, ListingModalBody, ListingModalFooter } from "@/components/user/shared/ListingModalLayout";
import { type BusinessProfileWizardProps } from './businessWizardProps';
import { useBusinessWizardSteps } from './UseBusinessWizardSteps';
export function BusinessProfileWizard(props: BusinessProfileWizardProps) {
    const businessWizardStepsState = useBusinessWizardSteps(props);
    const {
        wizardVariant, title, currentStep, formError, submissionStatus, isSubmitting, submitLabel,
        onNext, onHeaderBack, onStepChange, onSubmit, onCancel, children, router, steps,
    } = businessWizardStepsState;
    const fallbackStep = steps[0] ?? { label: "Details", title, description: "", content: null };
    const safeCurrentStep = Math.min(currentStep, Math.max(steps.length - 1, 0));
    const activeStep = steps[safeCurrentStep] ?? fallbackStep;
    const isFinalStep = safeCurrentStep === steps.length - 1;
    const primaryLabel = isFinalStep ? submitLabel : "Next";
    const formRef = useRef<HTMLFormElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (typeof window !== "undefined") {
            headingRef.current?.focus();
        }
    }, [safeCurrentStep]);
    const advance = async () => {
        await onNext();
        requestAnimationFrame(() => scrollToFirstError(formRef));
    };
    const handleClose = () => {
        if (onCancel) {
            onCancel();
        } else if (onHeaderBack) {
            onHeaderBack();
        } else {
            router.back();
        }
    };

    return (
        <ListingModalLayout
            title={title}
            onClose={handleClose}
            className="sm:max-w-2xl md:max-w-3xl"
        >
            <form ref={formRef}
                id="business-profile-wizard-form"
                className="flex flex-col flex-1 min-h-0"
                onSubmit={(e) => {
                    if (!isFinalStep) {
                        e.preventDefault();
                        void advance();
                        return;
                    }
                    onSubmit(e);
                    if (formError) {
                        scrollToFirstError(formRef);
                    }
                }}
                noValidate
            >
                {/* Step progress indicators */}
                <div className="shrink-0 px-4 pt-3 sm:px-6 sm:pt-4 flex items-center justify-between border-b border-border/40 pb-2.5" aria-hidden="true">
                    <span className="text-caption font-semibold uppercase tracking-wider text-primary">
                        Step {safeCurrentStep + 1} of {steps.length} • {activeStep.label}
                    </span>
                    <div className="flex gap-1.5">
                        {steps.map((_, idx) => (
                            <div
                                key={idx}
                                className={`h-[theme(spacing[1.5])] rounded-full transition-all duration-300 ${
                                    idx === safeCurrentStep
                                        ? "w-8 bg-primary"
                                        : idx < safeCurrentStep
                                            ? "w-4 bg-success"
                                            : "w-4 bg-border"
                                }`}
                            />
                        ))}
                    </div>
                </div>

                <ListingModalBody className="space-y-3.5">
                    {formError && <FormError message={formError} />}
                    {submissionStatus ? (
                        <div className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2.5 text-caption text-foreground" role="status" aria-live="polite">
                            <div className="flex items-start gap-3">
                                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" />
                                <div className="flex flex-col gap-0.5">
                                    <p className="font-semibold text-caption">{submissionStatus.title}</p>
                                    <p className="text-tiny leading-5 text-foreground-secondary">{submissionStatus.detail}</p>
                                </div>
                            </div>
                        </div>
                    ) : null}

                    <div>
                        <h2 ref={headingRef} tabIndex={-1} className="sr-only">
                            {activeStep.title}
                        </h2>
                        {activeStep.content}
                    </div>
                </ListingModalBody>

                <ListingModalFooter>
                    <div className="flex items-center justify-between gap-3 w-full">
                        {safeCurrentStep > 0 ? (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onStepChange(safeCurrentStep - 1)}
                                disabled={isSubmitting}
                                className="h-11 flex-1 sm:flex-initial rounded-xl border-border px-5 font-semibold text-foreground-secondary hover:bg-muted sm:w-auto cursor-pointer"
                            >
                                Back
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleClose}
                                disabled={isSubmitting}
                                className="h-11 flex-1 sm:flex-initial rounded-xl border-border px-5 font-semibold text-foreground-secondary hover:bg-muted sm:w-auto cursor-pointer"
                            >
                                Cancel
                            </Button>
                        )}

                        <Button
                            type={isFinalStep ? "submit" : "button"}
                            onClick={isFinalStep ? undefined : (event) => {
                                // WebKit can apply the new submit type during the same activation.
                                event.preventDefault();
                                void advance();
                            }}
                            disabled={isSubmitting}
                            className="h-11 flex-1 sm:flex-initial rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto cursor-pointer"
                        >
                            {isSubmitting && isFinalStep
                                ? (wizardVariant === "registration" ? "Submitting..." : "Saving...")
                                : primaryLabel}
                        </Button>
                    </div>
                </ListingModalFooter>
            </form>

            {children}
        </ListingModalLayout>
    );
}
