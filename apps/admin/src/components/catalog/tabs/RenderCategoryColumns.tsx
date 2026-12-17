"use client";
import { Edit, Trash2, Monitor } from "@esparex/ui";
import { CatalogActionsRow, CatalogActionIconButton, CatalogActiveToggleButton, CatalogCategoryIcon, CatalogEntityCell, CatalogListingTypeBadges } from "@/components/catalog/primitives";
import { Category } from "@esparex/contracts";
import { useCategoryDirectory, type CategoryFormData } from './useCategoryDirectory';

export function renderCategoryColumns(categoryDirectoryState: NonNullable<ReturnType<typeof useCategoryDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Category, CategoryFormData>['generateColumns']> {
    const { setDeletingCategory, handleToggleStatus, isTogglingId } = categoryDirectoryState;
    return (
        (openEditModal) => [
                    {
                        header: "Category",
                        cell: (category) => (
                            <CatalogEntityCell
                                icon={<CatalogCategoryIcon icon={category.icon} listingType={category.listingType} size={20} />}
                                iconClassName="bg-muted text-foreground-secondary"
                                title={category.name}
                                subtitle={category.slug}
                            />
                        ),
                    },

                    {
                        header: "Listing Types",
                        cell: (category) => <CatalogListingTypeBadges types={category.listingType} />,
                    },
                    {
                        header: "Screen Sizes",
                        cell: (category) =>
                            category.hasScreenSizes ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-1 text-tiny font-semibold text-primary">
           <Monitor size={11} aria-hidden="true" focusable="false" /> Yes
                                </span>
                            ) : (
                                <span className="text-tiny text-foreground-subtle">—</span>
                            ),
                    },
                    {
                        header: "Status",
                        cell: (category) => (
                            <CatalogActiveToggleButton
                                isActive={category.isActive}
                                onClick={() => void handleToggleStatus(category.id)}
                                disabled={isTogglingId === category.id}
                                loading={isTogglingId === category.id}
                            />
                        ),
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (category) => (
                            <CatalogActionsRow>
                                <CatalogActionIconButton
           onClick={() => openEditModal(category)}
           className="p-1.5 text-foreground-subtle hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
           title="Edit"
           icon={<Edit size={18} aria-hidden="true" focusable="false" />}
                                />
                                <CatalogActionIconButton
           onClick={() => setDeletingCategory(category)}
           className="p-1.5 text-foreground-subtle hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all"
           title="Delete"
           icon={<Trash2 size={18} aria-hidden="true" focusable="false" />}
                                />
                            </CatalogActionsRow>
                        ),
                    },
                ]
    );
}
