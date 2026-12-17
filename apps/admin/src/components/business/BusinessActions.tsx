"use client";
import type { ReactNode } from "react";
import { Eye, Pencil, Trash2, type ColumnDef } from "@esparex/ui";
import { Business } from "@esparex/contracts";

const ACTION_TONES: Record<"default" | "primary" | "success" | "danger" | "warning", string> = {
    default: "hover:bg-muted text-foreground-subtle hover:text-primary",
    primary: "hover:bg-primary/10 text-foreground-subtle hover:text-primary",
    success: "hover:bg-success/10 text-foreground-subtle hover:text-success",
    danger: "hover:bg-destructive/10 text-foreground-subtle hover:text-destructive",
    warning: "hover:bg-warning/10 text-foreground-subtle hover:text-warning",
};

export function BusinessActionButton({
    onClick,
    title,
    icon,
    tone = "default",
}: {
    onClick: () => void;
    title: string;
    icon: ReactNode;
    tone?: "default" | "primary" | "success" | "danger" | "warning";
}) {
    return (
        <button
            onClick={onClick}
            className={`p-1.5 rounded-lg transition-colors ${ACTION_TONES[tone]}`}
            title={title}
        >
            {icon}
        </button>
    );
}

export function createBusinessActionsColumn({
    onView,
    onEdit,
    onDelete,
    editTitle,
    deleteTitle,
    renderExtraActions,
    canEdit,
    canDelete,
}: {
    onView: (business: Business) => void;
    onEdit: (business: Business) => void;
    onDelete: (business: Business) => void;
    editTitle: string;
    deleteTitle: string;
    renderExtraActions?: (business: Business) => ReactNode;
    canEdit?: (business: Business) => boolean;
    canDelete?: (business: Business) => boolean;
}): ColumnDef<Business> {
    return {
        header: "Actions",
        id: "actions",
        cell: (business) => {
            const allowEdit = canEdit ? canEdit(business) : true;
            const allowDelete = canDelete ? canDelete(business) : true;

            return (
                <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                    <BusinessActionButton onClick={() => onView(business)} title="View Details" icon={<Eye size={15} />} />
                    {allowEdit ? (
                        <BusinessActionButton onClick={() => onEdit(business)} title={editTitle} tone="primary" icon={<Pencil size={15} />} />
                    ) : null}
                    {renderExtraActions?.(business)}
                    {allowDelete ? (
                        <BusinessActionButton onClick={() => onDelete(business)} title={deleteTitle} tone="danger" icon={<Trash2 size={15} />} />
                    ) : null}
                </div>
            );
        },
    };
}
