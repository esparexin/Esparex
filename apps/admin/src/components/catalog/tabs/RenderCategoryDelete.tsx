"use client";
import { AlertTriangle, Loader2, Button } from "@esparex/ui";
import { CatalogModal } from "@/components/catalog/CatalogModal";
import { useCategoryDirectory } from './useCategoryDirectory';

export function renderCategoryDelete(categoryDirectoryState: NonNullable<ReturnType<typeof useCategoryDirectory>>) {
    const { deletingCategory, setDeletingCategory, isDeleting, confirmDelete } = categoryDirectoryState;
    return (
        <CatalogModal
            isOpen={!!deletingCategory}
            onClose={() => !isDeleting && setDeletingCategory(null)}
            title="Delete Category"
        >
            <div className="p-6 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" focusable="false" />
                    <div>
                        <p className="text-body font-semibold text-destructive">
                            Cascade delete — this cannot be undone
                        </p>
                        <p className="mt-1 text-body text-destructive">
                            Deleting <strong>&ldquo;{deletingCategory?.name}&rdquo;</strong> will also
                            soft-delete all Brands, Models, Spare Parts, and Screen Sizes linked exclusively
                            to this category.
                        </p>
                    </div>
                </div>
                <p className="text-body text-foreground-secondary">
                    To hide this category temporarily, <strong>deactivate it</strong> instead of deleting.
                </p>
                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isDeleting}
                        onClick={() => setDeletingCategory(null)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={() => void confirmDelete()}
                    >
                        {isDeleting ? (
                            <><Loader2 size={14} className="animate-spin" /> Deleting…</>
                        ) : (
                            "Yes, Delete Category"
                        )}
                    </Button>
                </div>
            </div>
        </CatalogModal>
    );
}
