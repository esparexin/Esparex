"use client";
import { smartAlertFormSchema } from "@/schemas/smartAlertForm.schema";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/api/user/categories";
import { getCategories } from "@/lib/api/user/categories";
import { getBrands, type Brand, type DeviceModel } from "@/lib/api/user/masterData";
import { type CreateSmartAlertDialogProps, type SmartAlertLocationSelection } from './alertDialogProps';

export function useAlertLocation({
    open,
    onOpenChange,
    formData,
    updateFormData,
    onSubmit,
    onCancel,
    isEditing,
    isMutating,
    errors,
    globalError,
    autoFocusCategory,
}: CreateSmartAlertDialogProps) {

    const [selectedLocation, setSelectedLocation] = useState<SmartAlertLocationSelection | null>(null);
    const [keywordsTouched, setKeywordsTouched] = useState(false);
    if (!open && keywordsTouched) setKeywordsTouched(false);
    if (open && errors?.keywords && !keywordsTouched) setKeywordsTouched(true);

    const result = open && keywordsTouched ? smartAlertFormSchema.safeParse(formData) : undefined;
    const keywordError = result?.error?.issues.find(issue => issue.path[0] === "keywords")?.message;

    // Catalog states
    const [categories, setCategories] = useState<Category[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [models, setModels] = useState<DeviceModel[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(false);
    const [isLoadingBrands, setIsLoadingBrands] = useState(false);
    const [isLoadingModels, setIsLoadingModels] = useState(false);

    // Fetch categories on mount
    useEffect(() => {
        if (!open) return;
        let active = true;
        const load = async () => {
            if (active) setIsLoadingCategories(true);
            try {
                const res = await getCategories();
                if (active) setCategories(res);
            } catch {
                if (active) setCategories([]);
            } finally {
                if (active) setIsLoadingCategories(false);
            }
        };
        void load();
        return () => { active = false; };
    }, [open]);

    // Fetch brands when category changes
    useEffect(() => {
        const catObj = categories.find((c) => c.name === formData.category || c.slug === formData.category || c.id === formData.category);
        const catId = catObj?.id;
        let active = true;
        const load = async () => {
            if (!catId) {
                if (active) { setBrands([]); setModels([]); }
                return;
            }
            if (active) setIsLoadingBrands(true);
            try {
                const res = await getBrands(catId);
                if (active) setBrands(res);
            } catch {
                if (active) setBrands([]);
            } finally {
                if (active) setIsLoadingBrands(false);
            }
        };
        void load();
        return () => { active = false; };
    }, [formData.category, categories]);

    return {
        open, onOpenChange, formData, updateFormData, onSubmit, onCancel, isEditing, isMutating,
        errors: keywordError ? { ...errors, keywords: keywordError } : errors,
        onKeywordsBlur: () => setKeywordsTouched(true),
        globalError, autoFocusCategory, selectedLocation, setSelectedLocation,
        categories, brands, models, setModels, isLoadingCategories, isLoadingBrands,
        isLoadingModels, setIsLoadingModels,
    };
}
