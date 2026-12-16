"use client";
import { useSearchParams } from "next/navigation";
import { type Location } from "@/types/location";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { locationsTabs } from "@/components/layout/adminModuleTabSets";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { LocationFormFields, type LocationFormData } from "./components/LocationFormFields";
import { LocationDeleteModal } from "./components/LocationDeleteModal";
import { useLocationDirectory } from './useLocationDirectory';
import { renderLocationValidation } from './renderLocationValidation';
import { renderLocationEditor } from './renderLocationEditor';
import { renderLocationColumns } from './RenderLocationColumns';
import { renderLocationFilters } from './RenderLocationFilters';
import { normalizeStatusParam, normalizeLevelParam } from './locationParams';

function LocationsPageContent(...args: Parameters<typeof useLocationDirectory>) {
    const locationDirectoryState = useLocationDirectory(...args);
    const {
        stateOptions, deletingLocation, setDeletingLocation, isDeleting, locations, loading, error,
        handleCreate, handleUpdate, pagination, confirmDelete, replaceQueryState,
    } = locationDirectoryState;

    return (
        <>
            <CatalogPageTemplate<Location, LocationFormData>
                title="Location Management"
                description="Manage hierarchy-based master locations used by posting, reverse geocoding, and location analytics."
                tabs={locationsTabs}
                createLabel="Add Location"
                csvFileName="locations.csv"
                items={locations}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={handleCreate}
                handleUpdate={handleUpdate}
                defaultFormData={{
                    name: "",
                    level: "city",
                    parentId: "",
                    parentStateId: "",
                    longitude: "",
                    latitude: "",
                    isActive: true,
                    country: "India",
                }}
                customSubmitValidation={renderLocationValidation()}
                onModalOpen={renderLocationEditor(locationDirectoryState)}
                generateColumns={renderLocationColumns(locationDirectoryState)}
                filterLayoutClassName="md:grid-cols-5"
                filtersRenderer={
                    renderLocationFilters(locationDirectoryState)
                }
                formRenderer={(formData, setFormData) => (
                    <LocationFormFields
                        formData={formData}
                        setFormData={setFormData}
                        stateOptions={stateOptions}
                    />
                )}
            />

            <LocationDeleteModal
                deletingLocation={deletingLocation}
                isDeleting={isDeleting}
                onClose={() => setDeletingLocation(null)}
                onConfirm={() => void confirmDelete()}
            />
        </>
    );
}

export default function LocationsPage() {
    const searchParams = useSearchParams();

    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialStatus = normalizeStatusParam(searchParams.get("status"));
    const initialState = normalizeSearchParamValue(searchParams.get("state"));
    const initialLevel = normalizeLevelParam(searchParams.get("level"));
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    return (
        <LocationsPageContent
            initialSearch={initialSearch}
            initialStatus={initialStatus}
            initialState={initialState}
            initialLevel={initialLevel}
            initialPage={initialPage}
        />
    );
}
