"use client";
import { AlertTriangle, Loader2, Button } from "@esparex/ui";
import { CatalogModal } from "@/components/catalog/CatalogModal";
import { useSparePartDirectory } from './useSparePartDirectory';

export function renderPartDeletion(sparePartDirectoryState: NonNullable<ReturnType<typeof useSparePartDirectory>>) {
    const { deletingItem, setDeletingItem, isDeleting, confirmDelete } = sparePartDirectoryState;
    return (
        <CatalogModal
            isOpen={!!deletingItem}
            onClose={() => !isDeleting && setDeletingItem(null)}
            title="Delete Spare Part"
        >
            <div className="space-y-6">
                <div className="flex items-start gap-4 p-4 bg-warning/10 rounded-lg border border-warning/20">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center text-warning">
                        <AlertTriangle size={24} />
                    </div>
                    <div className="space-y-1">
                        <h4 className="text-body font-bold text-warning-dark uppercase tracking-tight">Destructive Action</h4>
                        <p className="text-body text-warning-dark leading-relaxed">
                            Are you sure you want to delete <span className="font-bold">&quot;{deletingItem?.name}&quot;</span>?
                            This cannot be undone.
                        </p>
                    </div>
                </div>

                <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
                    <h4 className="flex items-center gap-2 text-body font-semibold text-destructive leading-none mb-2">
                        Cascade Impact Warning
                    </h4>
                    <p className="text-caption text-destructive leading-relaxed">
                        Any User Ads using this Master Part will lose their reference, although the ads themselves will persist.
                    </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        variant="outline"
                        disabled={isDeleting}
                        onClick={() => setDeletingItem(null)}
                    >
                        Cancel
                    </Button>
                    <Button
                        autoFocus
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={confirmDelete}
                    >
                        {isDeleting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            "Confirm Delete"
                        )}
                    </Button>
                </div>
            </div>
        </CatalogModal>
    );
}
