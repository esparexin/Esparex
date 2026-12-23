"use client";

import { useRouter } from "next/navigation";
import { ListingModalLoading } from "../shared/ListingModalLayout";
import { useListingEditPreload } from "../shared/useListingEditPreload";
import { usePostAdAction } from "./context";

export function EditAdWrapper({ children, editId }: { children: React.ReactNode; editId: string }) {
    const router = useRouter();
    const { initializeFromListing } = usePostAdAction();
    const { isFetchingData, retryLoad } = useListingEditPreload(editId, initializeFromListing);

    if (isFetchingData || retryLoad) {
        return <ListingModalLoading onClose={() => router.back()} retryLoad={retryLoad} />;
    }

    return (
        <div className="edit-ad-wrapper relative">
            <div className="bg-warning/10 border-b border-warning/30 p-4 text-foreground text-body text-center">
                <strong>Editing Listing:</strong> Changes to title, description, price, or images may require re-approval.
            </div>
            {children}
        </div>
    );
}
