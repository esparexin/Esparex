"use client";
import { Wrench } from "@esparex/ui";
import { CatalogCategoryTags, CatalogEditDeleteActions, CatalogEntityCell, CatalogActiveToggleButton } from "@/components/catalog/primitives";
import { SparePart } from "@esparex/contracts";
import { useSparePartDirectory, type SparePartFormData } from './useSparePartDirectory';

export function renderSparePartColumns(sparePartDirectoryState: NonNullable<ReturnType<typeof useSparePartDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<SparePart, SparePartFormData>['generateColumns']> {
    const { toggleStatus, isTogglingId, categories, assignableSpareCategoryIds, setDeletingItem } = sparePartDirectoryState;
    return (
        (openEditModal) => [
                    {
                        header: "Part Name",
                        cell: (part) => (
                            <CatalogEntityCell
                                icon={<Wrench size={20} />}
                                iconClassName="bg-info/10 text-info"
                                title={part.name}
                                subtitle={part.slug}
                            />
                        ),
                    },
                    {
                        header: "Categories",
                        cell: (part) => (
                            <CatalogCategoryTags
                                categoryIds={part.categoryIds || []}
                                categories={categories}
                                validateId={(id: string) => assignableSpareCategoryIds.has(id)}
                            />
                        ),
                    },
                    {
                        header: "Status",
                        cell: (part) => (
                            <CatalogActiveToggleButton
                                isActive={part.isActive !== false}
                                onClick={() => toggleStatus(part.id, part.isActive !== false)}
                                disabled={!!isTogglingId && isTogglingId !== part.id}
                                loading={isTogglingId === part.id}
                            />
                        ),
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (part) => (
                            <CatalogEditDeleteActions
                                onEdit={() => openEditModal(part)}
                                onDelete={() => setDeletingItem(part)}
                            />
                        ),
                    },
                ]
    );
}
