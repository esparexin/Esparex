"use client";
import { type ColumnDef } from "@esparex/ui";
import { z } from "zod";

export interface CatalogPageTemplateProps<TItem extends { id: string }, TFormData> {
    title: string;
    description: string;

    tabs?: import("@/components/layout/AdminModuleTabs").AdminTabItem[];

    items: TItem[];
    loading: boolean;
    error: string | null;

    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages?: number;
    };
    setPage: (page: number) => void;

    handleCreate: (data: TFormData) => Promise<boolean>;
    handleUpdate: (id: string, data: TFormData) => Promise<boolean>;

    generateColumns: (openEditModal: (item: TItem) => void) => ColumnDef<TItem>[];
    filtersRenderer: React.ReactNode;
    filterLayoutClassName?: string;
    csvFileName: string;

    defaultFormData: TFormData;
    validationSchema?: z.ZodSchema;
    formRenderer: (
        formData: TFormData,
        setFormData: React.Dispatch<React.SetStateAction<TFormData>>,
        isEditing: boolean,
        editingItem: TItem | null
    ) => React.ReactNode;
    customSubmitValidation?: (formData: TFormData) => string | null;

    onModalOpen?: (item: TItem | null, setFormData: React.Dispatch<React.SetStateAction<TFormData>>) => void;
    onModalClose?: () => void;

    createLabel?: string | null;
    modalTitleConfig?: { create: string; edit: string };
    emptyMessage?: string;
    isNested?: boolean;
    selectedCount?: number;
    bulkActions?: React.ReactNode;
}
