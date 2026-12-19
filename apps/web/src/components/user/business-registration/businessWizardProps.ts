"use client";
import { type ReactNode } from "react";
import type { User } from "@esparex/contracts";
import type { StepData } from "./types";

export interface BusinessProfileWizardProps {
    wizardVariant: "registration" | "application-edit" | "live-edit";
    title: string;
    user: User | null;
    currentStep: number;
    formData: StepData;
    setFormData: React.Dispatch<React.SetStateAction<StepData>>;
    formError: string | null;
    submissionStatus?: {
        title: string;
        detail: string;
    } | null;
    isSubmitting: boolean;
    submitLabel: string;
    onNext: () => Promise<void>;
    onHeaderBack: () => void;
    onStepChange: (step: number) => void;
    onSubmit: React.FormEventHandler<HTMLFormElement>;
    onCancel?: () => void;
    children?: ReactNode;
}
