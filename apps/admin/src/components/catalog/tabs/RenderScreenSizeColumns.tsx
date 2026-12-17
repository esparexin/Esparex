"use client";
import { Monitor } from "@esparex/ui";
import type { ScreenSize } from "@esparex/contracts";
import { CatalogActiveToggleButton, CatalogEditDeleteActions, CatalogEntityCell } from "@/components/catalog/primitives";
import type { ScreenSizeMutationPayload } from "@/lib/api/screenSizes";
import { useScreenSizeDirectory } from './useScreenSizeDirectory';

export function renderScreenSizeColumns(screenSizeDirectoryState: NonNullable<ReturnType<typeof useScreenSizeDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<ScreenSize, ScreenSizeMutationPayload>['generateColumns']> {
    const { categories, handleToggleStatus, setDeletingScreenSize } = screenSizeDirectoryState;
    return (
        (openEditModal) => [
                    {
                        header: "Screen Size",
                        cell: (screenSize) => (
                            <CatalogEntityCell
                                icon={<Monitor size={20} />}
                                iconClassName="bg-primary-subtle text-primary"
                                title={screenSize.size}
                                subtitle={screenSize.name}
                            />
                        ),
                    },
                    {
                        header: "Category",
                        cell: (screenSize) => {
                            const category = categories.find((cat) => cat.id === screenSize.categoryId);
                            return <span className="text-body font-medium text-foreground-secondary">{category?.name || screenSize.categoryId || "—"}</span>;
                        },
                    },
                    {
                        header: "Sort Order",
                        cell: (screenSize) => <span className="text-body font-semibold text-foreground-secondary">{screenSize.value}</span>,
                    },
                    {
                        header: "Status",
                        cell: (screenSize) => (
                            <CatalogActiveToggleButton
                                isActive={screenSize.isActive}
                                onClick={() => void handleToggleStatus(screenSize.id)}
                            />
                        ),
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (screenSize) => (
                            <CatalogEditDeleteActions
                                onEdit={() => openEditModal(screenSize)}
                                onDelete={() => setDeletingScreenSize(screenSize)}
                            />
                        ),
                    },
                ]
    );
}
