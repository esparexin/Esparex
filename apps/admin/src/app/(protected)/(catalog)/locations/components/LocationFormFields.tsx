"use client";
import { CatalogCheckboxCard, CatalogSelectField, CatalogTextInputField } from "@/components/catalog/primitives";
import { useLocationFormFieldsModel, type LocationFormLevel } from './useLocationFormFieldsModel';

export { type LocationFormData } from './useLocationFormFieldsModel';
export function LocationFormFields(...args: Parameters<typeof useLocationFormFieldsModel>) {
    const locationFormFieldsModelState = useLocationFormFieldsModel(...args);
    const { formData, setFormData, stateOptions, cityOptions } = locationFormFieldsModelState;

    return (
        <div className="space-y-4">
            <CatalogSelectField
                label="Location Level"
                value={formData.level}
                onChange={(level) =>
                    setFormData((prev) => ({
                        ...prev,
                        level: level as LocationFormLevel,
                        parentId: "",
                        parentStateId: "",
                    }))
                }
                options={[
                    { value: "state", label: "State" },
                    { value: "city", label: "City" },
                    { value: "area", label: "Area" },
                ]}
            />

            <CatalogTextInputField
                label="Name"
                placeholder="e.g. Maharashtra or Mumbai"
                value={formData.name}
                onChange={(name) => setFormData((prev) => ({ ...prev, name }))}
            />

            {formData.level === "city" && (
                <CatalogSelectField
                    label="Parent State"
                    value={formData.parentId}
                    onChange={(parentId) => setFormData((prev) => ({ ...prev, parentId }))}
                    options={stateOptions.map((state) => ({
                        value: state.id,
                        label: state.name,
                    }))}
                    required
                    placeholder="Select a state"
                />
            )}

            {formData.level === "area" && (
                <>
                    <CatalogSelectField
                        label="State"
                        value={formData.parentStateId}
                        onChange={(parentStateId) =>
                            setFormData((prev) => ({
                                ...prev,
                                parentStateId,
                                parentId: "",
                            }))
                        }
                        options={stateOptions.map((state) => ({
                            value: state.id,
                            label: state.name,
                        }))}
                        required
                        placeholder="Select a state"
                    />

                    <CatalogSelectField
                        label="Parent City"
                        value={formData.parentId}
                        onChange={(parentId) => setFormData((prev) => ({ ...prev, parentId }))}
                        options={cityOptions.map((city) => ({
                            value: city.id,
                            label: city.name,
                        }))}
                        required
                        placeholder={formData.parentStateId ? "Select a city" : "Select a state first"}
                    />
                </>
            )}

            <div className="grid grid-cols-2 gap-4">
                <CatalogTextInputField
                    label="Longitude"
                    placeholder="e.g. 72.8777"
                    value={formData.longitude}
                    onChange={(longitude) => setFormData((prev) => ({ ...prev, longitude }))}
                />
                <CatalogTextInputField
                    label="Latitude"
                    placeholder="e.g. 19.0760"
                    value={formData.latitude}
                    onChange={(latitude) => setFormData((prev) => ({ ...prev, latitude }))}
                />
            </div>

            <div className="grid grid-cols-1 gap-4">
                <CatalogCheckboxCard
                    checked={formData.isActive}
                    onChange={(isActive) => setFormData((prev) => ({ ...prev, isActive }))}
                    label="Active"
                />
            </div>
        </div>
    );
}
