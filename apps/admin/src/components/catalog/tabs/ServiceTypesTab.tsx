"use client";
import { Wrench } from "@esparex/ui";
import { CatalogBoundNameCategoryFields } from "@/components/catalog/CatalogNameCategoryFields";
import { CatalogActiveCheckboxField, CatalogCategoryTags, CatalogEntityCell, CatalogActiveToggleButton, CatalogEditDeleteActions, CatalogSearchAndCategoryFilters } from "@/components/catalog/primitives";
import { CatalogDeleteModal } from "@/components/catalog/CatalogDeleteModal";
import { type ServiceType } from "@/hooks/useAdminServiceTypes";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { validateRequiredCategoryIds } from "@/components/catalog/catalogDomainUtils";
import type { ServiceTypeMutationPayload } from "@/lib/api/serviceTypes";
import { useServiceTypesTabModel } from './useServiceTypesTabModel';

export default function ServiceTypesTab() {
    const serviceTypesTabModelState = useServiceTypesTabModel();
    const {
        initialCategoryId, initialStatus, categories, serviceTypes, loading, error, pagination,
        handleToggleStatus, handleCreate, handleUpdate, searchInput, setSearchInput,
        deletingServiceType, setDeletingServiceType, isDeleting, closeDelete, replaceQueryState,
        confirmDelete, categoryOptions,
    } = serviceTypesTabModelState;

    return (
        <>
            <CatalogPageTemplate<ServiceType, ServiceTypeMutationPayload>
                isNested={true}
                title="Service Types"
                description="Manage service type master data used in business service listings."
                createLabel="Add Service Type"
                csvFileName="service-types.csv"
                items={serviceTypes}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={handleCreate}
                handleUpdate={handleUpdate}
                defaultFormData={{ name: "", categoryIds: [], isActive: true }}
                customSubmitValidation={(formData) => {
                    return validateRequiredCategoryIds(formData.categoryIds);
                }}
                onModalOpen={(item, setFormData) => {
                    if (item) {
                        setFormData({
                            name: item.name,
                            categoryIds: item.categoryIds || [],
                            isActive: item.isActive,
                        });
                    }
                }}
                generateColumns={(openEditModal) => [
                    {
                        header: "Service Type",
                        cell: (serviceType) => (
                            <CatalogEntityCell
                                icon={<Wrench size={20} />}
                                iconClassName="bg-primary-subtle text-primary"
                                title={serviceType.name}
                            />
                        ),
                    },
                    {
                        header: "Categories",
                        cell: (serviceType) => (
                            <CatalogCategoryTags
                                categoryIds={serviceType.categoryIds || []}
                                categories={categories}
                            />
                        ),
                    },
                    {
                        header: "Status",
                        cell: (serviceType) => (
                            <CatalogActiveToggleButton
                                isActive={serviceType.isActive}
                                onClick={() => void handleToggleStatus(serviceType)}
                            />
                        ),
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (serviceType) => (
                            <CatalogEditDeleteActions
                                onEdit={() => openEditModal(serviceType)}
                                onDelete={() => setDeletingServiceType(serviceType)}
                            />
                        ),
                    },
                ]}
                filterLayoutClassName="md:grid-cols-3"
                filtersRenderer={
                    <CatalogSearchAndCategoryFilters
                        searchValue={searchInput}
                        searchPlaceholder="Search service types..."
                        onSearchChange={setSearchInput}
                        categories={categoryOptions}
                        categoryValue={initialCategoryId}
                        onCategoryChange={(categoryId) =>
                            replaceQueryState({
                                categoryId: categoryId !== "all" ? categoryId : null,
                                page: null,
                            })
                        }
                        withCategoryFilterIcon
                        statusValue={initialStatus}
                        onStatusChange={(status) =>
                            replaceQueryState({
                                status: status !== "all" ? status : null,
                                page: null,
                            })
                        }
                    />
                }
                formRenderer={(formData, setFormData) => (
                    <>
                        <CatalogBoundNameCategoryFields
                            formData={formData}
                            setFormData={setFormData}
                            nameLabel={
                                <>
                                    Name <span className="text-destructive">*</span>
                                </>
                            }
                            namePlaceholder="e.g. Screen Replacement"
                            categoryLabel={
                                <>
                                    Assigned Categories <span className="text-destructive">*</span>
                                </>
                            }
                            categoryOptions={categoryOptions}
                        />

                        <CatalogActiveCheckboxField
                            checked={formData.isActive}
                            onChange={(isActive) => setFormData((prev) => ({ ...prev, isActive }))}
                            label="Active"
                        />
                    </>
                )}
            />

            <CatalogDeleteModal
                isOpen={!!deletingServiceType}
                itemName={deletingServiceType?.name || ""}
                isDeleting={isDeleting}
                onClose={closeDelete}
                onConfirm={confirmDelete}
            />
        </>
    );
}
