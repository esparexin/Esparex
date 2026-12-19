import { scrollToFirstError } from "@/lib/formHelpers";
import { getPreferredScrollBehavior } from "@/lib/utils";
import { Dispatch, SetStateAction, useCallback } from "react";
import { Path, UseFormReturn } from "react-hook-form";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import type { CategoryFilter } from "@esparex/contracts";
import type { SparePart } from "@/lib/api/user/masterData";
import { trackPostAdEvent } from "@/lib/analytics/trackPostAd";
import { getStepFields } from "../config/postAdStepFields";
import { validateIdentityStep } from './identityStepValidation';

interface UsePostAdStepNavigationProps {
    form: UseFormReturn<PostAdFormData>;
    currentStep: number;
    setCurrentStep: Dispatch<SetStateAction<number>>;
    setStepValidationAttempts: Dispatch<SetStateAction<Record<number, boolean>>>;
    requiresScreenSize: boolean;
    categoryFilters?: CategoryFilter[];
    trigger: UseFormReturn<PostAdFormData>["trigger"];
    maxStep?: number;
    availableSpareParts?: SparePart[];
}

export function usePostAdStepNavigation({
    form,
    currentStep,
    setCurrentStep,
    setStepValidationAttempts,
    requiresScreenSize,
    categoryFilters = [],
    trigger,
    maxStep = 2,
    availableSpareParts = [],
}: UsePostAdStepNavigationProps) {
    const nextStep = useCallback(async () => {
        setStepValidationAttempts((prev) =>
            prev[currentStep] ? prev : { ...prev, [currentStep]: true }
        );
        const hasErrors = currentStep === 1 && validateIdentityStep({
            form, requiresScreenSize, categoryFilters, availableSpareParts,
        });

        let fieldsToValidate = getStepFields(currentStep) as Path<PostAdFormData>[];

        // For step 1, screenSize is conditional: only validate it when required.
        // Replace "model" with "screenSize" in the validation list when screenSize is required.
        if (currentStep === 1 && requiresScreenSize) {
            fieldsToValidate = fieldsToValidate.map(
                (f) => (f === "model" ? "screenSize" : f)
            ) as Path<PostAdFormData>[];
        }

        const isValid = !hasErrors && await trigger(fieldsToValidate);
        if (isValid) {
            trackPostAdEvent({ event: "step_completed", step: currentStep });
            if (currentStep < maxStep) {
                setCurrentStep((prev) => prev + 1);
                document.querySelector("[data-post-ad-scroll]")?.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
            }
            return;
        }

        trackPostAdEvent({ event: "validation_error", step: currentStep });
        requestAnimationFrame(() => {
            const current = document.querySelector<HTMLElement>("[data-post-ad-scroll] > :not([hidden])");
            if (current) scrollToFirstError({ current });
        });
    }, [
        currentStep,
        categoryFilters,
        form,
        maxStep,
        requiresScreenSize,
        availableSpareParts,
        setCurrentStep,
        setStepValidationAttempts,
        trigger,
    ]);

    const prevStep = useCallback(() => {
        if (currentStep > 1) {
            setCurrentStep((prev) => prev - 1);
            document.querySelector("[data-post-ad-scroll]")?.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
        }
    }, [currentStep, setCurrentStep]);

    return {
        nextStep,
        prevStep,
    };
}
