"use client";
import { XCircle, AlertTriangle } from "@esparex/ui";
import { useBrandDirectory } from './useBrandDirectory';

export function renderBrandConflict(brandDirectoryState: NonNullable<ReturnType<typeof useBrandDirectory>>) {
    const { deletingBrand, deleteError } = brandDirectoryState;
    return (
        deleteError ? (
                    <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 space-y-2">
                        <div className="flex items-start gap-3">
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                            <div>
         <p className="text-body font-semibold text-destructive">
             Deletion Blocked (409 Conflict)
         </p>
         <p className="mt-1 text-body text-destructive">
             {deleteError.message}
         </p>
                            </div>
                        </div>
                        {deleteError.details && (
                            <div className="mt-2 pl-8 space-y-1">
         <p className="text-caption font-semibold text-destructive uppercase tracking-wider">
             Active Dependencies:
         </p>
         <ul className="text-caption text-destructive list-disc list-inside space-y-1">
             {typeof deleteError.details.listings === "number" && deleteError.details.listings > 0 && (
                 <li>Marketplace Listings: <strong>{deleteError.details.listings}</strong></li>
             )}
             {typeof deleteError.details.models === "number" && deleteError.details.models > 0 && (
                 <li>Catalog Models: <strong>{deleteError.details.models}</strong></li>
             )}
             {typeof deleteError.details.spareParts === "number" && deleteError.details.spareParts > 0 && (
                 <li>Spare Parts: <strong>{deleteError.details.spareParts}</strong></li>
             )}
             {typeof deleteError.details.screenSizes === "number" && deleteError.details.screenSizes > 0 && (
                 <li>Screen Sizes: <strong>{deleteError.details.screenSizes}</strong></li>
             )}
             {typeof deleteError.details.smartAlerts === "number" && deleteError.details.smartAlerts > 0 && (
                 <li>Smart Alerts: <strong>{deleteError.details.smartAlerts}</strong></li>
             )}
         </ul>
                            </div>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                            <div>
         <p className="text-body font-semibold text-destructive">
             Cascade delete — this cannot be undone
         </p>
         <p className="mt-1 text-body text-destructive">
             Deleting <strong>&ldquo;{deletingBrand?.name}&rdquo;</strong> will also
             soft-delete all Models and Spare Parts linked exclusively to this brand.
         </p>
                            </div>
                        </div>
                        <p className="text-body text-foreground-secondary">
                            To hide this brand temporarily, <strong>deactivate it</strong> instead of deleting.
                        </p>
                    </>
                )
    );
}
