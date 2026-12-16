"use client";
import { useRouter } from "next/navigation";
import { StepBasicDetails } from "./StepBasicDetails";
import { StepAddress } from "./StepAddress";
import { FileUploadCard } from "./FileUploadCard";
import { ShopPhotosField } from "./ShopPhotosField";
import { BUSINESS_DOCUMENT_ACCEPT } from "@/schemas/businessUpload.validators";
import { type BusinessProfileWizardProps } from './businessWizardProps';

export function useBusinessWizardSteps({
    wizardVariant,
    title,
    user,
    currentStep,
    formData,
    setFormData,
    formError,
    submissionStatus,
    isSubmitting,
    submitLabel,
    onNext,
    onHeaderBack,
    onStepChange,
    onSubmit,
    onCancel,
    children,
}: BusinessProfileWizardProps) {

    const router = useRouter();
    const showDocumentsStep = wizardVariant !== "live-edit";

    const steps = [
        {
            label: "Business info",
            title: "Business information",
            description: "Add the business name, contact email, current location proof, and full address reviewers need first.",
            content: (
                <div className="flex flex-col gap-4">
                    <StepBasicDetails
                        formData={formData}
                        setFormData={setFormData}
                        user={user}
                    />
                    <div className="border-t border-border/60 pt-4">
                        <StepAddress
                            formData={formData}
                            setFormData={setFormData}
                        />
                    </div>
                </div>
            ),
        },
        {
            label: "Verification",
            title: wizardVariant === "live-edit" ? "Photos and review" : "Verification and review",
            description:
                wizardVariant === "live-edit"
                    ? "Refresh shop photos and review the business profile before saving."
                    : "Upload verification documents, add shop photos, and confirm everything before you submit.",
            content: (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
                    <ShopPhotosField
                        formData={formData}
                        setFormData={setFormData}
                    />

                    {showDocumentsStep ? (
                        <>
                            <FileUploadCard
                                title="Owner ID proof"
                                file={formData.idProof}
                                onUpload={(file) => setFormData({ ...formData, idProof: file })}
                                onRemove={() => setFormData({ ...formData, idProof: null })}
                                accept={BUSINESS_DOCUMENT_ACCEPT}
                                error={formData.errors?.idProof}
                            />

                            <FileUploadCard
                                title="Business proof"
                                file={formData.businessProof}
                                onUpload={(file) => setFormData({ ...formData, businessProof: file })}
                                onRemove={() => setFormData({ ...formData, businessProof: null })}
                                accept={BUSINESS_DOCUMENT_ACCEPT}
                                error={formData.errors?.businessProof}
                            />
                        </>
                    ) : null}
                </div>
            ),
        },
    ];

    return {
        wizardVariant, title, currentStep, formError, submissionStatus, isSubmitting, submitLabel,
        onNext, onHeaderBack, onStepChange, onSubmit, onCancel, children, router, steps,
    };
}
