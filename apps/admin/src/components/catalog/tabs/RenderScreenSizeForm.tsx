"use client";
import type { ScreenSize } from "@esparex/contracts";
import { CatalogActiveCheckboxField, CatalogSelectField, CatalogTextInputField } from "@/components/catalog/primitives";
import type { ScreenSizeMutationPayload } from "@/lib/api/screenSizes";
import { useScreenSizeDirectory } from './useScreenSizeDirectory';

export function renderScreenSizeForm(screenSizeDirectoryState: NonNullable<ReturnType<typeof useScreenSizeDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<ScreenSize, ScreenSizeMutationPayload>['formRenderer']> {
    const { categoryOptions } = screenSizeDirectoryState;
    return function ScreenSizeForm(formData, setFormData) {
        return (
                    <>
                        <div className="grid grid-cols-2 gap-4">
                            <CatalogTextInputField
          label="Size"
          placeholder='e.g. 55"'
          value={formData.size}
          onChange={(size) => setFormData((prev) => ({ ...prev, size }))}
                            />
                            <div className="space-y-1.5">
          <label className="text-tiny font-bold text-foreground-tertiary uppercase tracking-wider">Sort Order</label>
          <input
              required
              type="number"
              min={1}
              className="w-full px-4 py-2 bg-background border border-input rounded-lg text-body-lg md:text-body text-foreground font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              value={formData.value}
              onChange={(e) => setFormData((prev) => ({ ...prev, value: Number(e.target.value) }))}
          />
                            </div>
                        </div>

                        <CatalogTextInputField
                            label="Display Name (Optional)"
                            placeholder='e.g. 55" TV'
                            value={formData.name}
                            required={false}
                            onChange={(name) => setFormData((prev) => ({ ...prev, name }))}
                        />

                        <CatalogSelectField
                            label="Category"
                            placeholder="Select Category"
                            value={formData.categoryId}
                            options={categoryOptions.map((opt) => ({ value: opt.id, label: opt.name }))}
                            required
                            onChange={(categoryId) => setFormData((prev) => ({ ...prev, categoryId }))}
                        />

                        <CatalogActiveCheckboxField
                            checked={formData.isActive}
                            onChange={(isActive) => setFormData((prev) => ({ ...prev, isActive }))}
                        />
                    </>
        );
    };
}
