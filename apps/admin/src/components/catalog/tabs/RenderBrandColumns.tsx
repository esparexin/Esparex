"use client";
import { Tag, CheckCircle, XCircle } from "@esparex/ui";
import { deriveCatalogLifecycleStatus, getEntityCategoryIds } from "@/components/catalog/catalogDomainUtils";
import { CatalogActionsRow, CatalogActionIconButton, CatalogActiveToggleButton, CatalogCategoryTags, CatalogEntityCell, CatalogEditDeleteActionPair } from "@/components/catalog/primitives";
import { Brand } from "@esparex/contracts";
import { useBrandDirectory } from './useBrandDirectory';

export function renderBrandColumns(brandDirectoryState: NonNullable<ReturnType<typeof useBrandDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Brand, { name: string; categoryIds: string[]; isActive: boolean }>['generateColumns']> {
    const {
        handleToggleStatus, handleApprove, setDeletingBrand, setRejectingBrand, setRejectionReason,
        categories,
    } = brandDirectoryState;
    return (
        (openEditModal) => [
                    {
                        header: "Brand",
                        cell: (brand) => (
                            <CatalogEntityCell
                                icon={<Tag size={20} />}
                                iconClassName="bg-warning/10 text-warning"
                                title={brand.name}
                            />
                        )
                    },
                    {
                        header: "Categories",
                        cell: (brand) => (
                            <CatalogCategoryTags
                                categoryIds={getEntityCategoryIds(brand)}
                                categories={categories}
                            />
                        )
                    },
                    {
                        header: "Status",
                        cell: (brand) => {
                            if (brand.isDeleted) {
                                return (
           <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-tiny font-bold uppercase tracking-wider bg-muted text-foreground-secondary">
               Deleted
           </span>
                               );
                            }
                            return (
                                <CatalogActiveToggleButton
           isActive={brand.isActive}
           onClick={() => void handleToggleStatus(brand.id)}
                                />
                            );
                        }
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (brand) => {
                            const lifecycleStatus = deriveCatalogLifecycleStatus(brand);
                            if (brand.isDeleted) {
                                return (
           <div className="text-caption font-medium text-foreground-subtle">
               Hidden record
           </div>
                                );
                            }
                            return (
                                <CatalogActionsRow>
           {lifecycleStatus === 'pending' && (
               <>
                   <CatalogActionIconButton
                       onClick={() => void handleApprove(brand.id)}
                       className="p-1.5 text-success hover:bg-success/10 rounded-lg transition-all"
                       title="Approve"
                       icon={<CheckCircle size={18} />}
                   />
                   <CatalogActionIconButton
                       onClick={() => {
                           setRejectionReason("");
                           setRejectingBrand(brand);
                       }}
                       className="p-1.5 text-warning hover:bg-warning/10 rounded-lg transition-all"
                       title="Reject"
                       icon={<XCircle size={18} />}
                   />
               </>
           )}
           <CatalogEditDeleteActionPair
               onEdit={() => openEditModal(brand)}
               onDelete={() => setDeletingBrand(brand)}
           />
                                </CatalogActionsRow>
                            );
                        }
                    }
                ]
    );
}
