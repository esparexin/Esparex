"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getListingById } from "@/lib/api/user/listings";
import { usePostAdAction } from "./context";
import { Loader2 } from "@esparex/ui";

export function EditAdWrapper({ children }: { children: React.ReactNode }) {
    const params = useParams();
    const id = params?.id as string | undefined;
    const { initializeFromListing, setLoadError } = usePostAdAction();

    const [isLoading, setIsLoading] = useState(!!id);
    const [error, setError] = useState<string | null>(!id ? "No listing ID provided in route" : null);

    const initializedIdRef = useRef<string | null>(null);
    const [prevId, setPrevId] = useState(id);
    if (prevId !== id) {
        setPrevId(id);
        setIsLoading(!!id);
        setError(!id ? "No listing ID provided in route" : null);
    }

    useEffect(() => {
        if (!id) return;
        if (initializedIdRef.current === id) return;

        let isMounted = true;

        async function fetchListing() {
            try {
                const data = await getListingById(id as string);
                if (!data) {
                    throw new Error("Listing not found or you do not have permission to edit it.");
                }
                if (isMounted) {
                    initializedIdRef.current = id ?? null;
                    await initializeFromListing(data);
                    // Ensure loading state clears in the component regardless
                    // of what initializeFromListing does to context state.
                    setIsLoading(false);
                }
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : "Failed to load listing for editing";
                if (isMounted) {
                    setError(message);
                    setLoadError(message);
                    setIsLoading(false);
                }
            }
        }

        fetchListing();

        return () => {
            isMounted = false;
        };
    }, [id, initializeFromListing, setLoadError]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading listing data...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center px-4">
                <div className="border border-destructive/20 bg-destructive/10 text-destructive p-6 rounded-xl max-w-md w-full">
                    <h3 className="font-semibold text-h4 mb-2">Error Loading Listing</h3>
                    <p className="text-body text-destructive">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-ad-wrapper relative">
            <div className="bg-warning/10 border-b border-warning/30 p-4 text-warning-dark dark:text-warning text-body text-center">
                <strong>Editing Listing:</strong> Changes to title, description, price, or images may require re-approval.
            </div>
            {children}
        </div>
    );
}
