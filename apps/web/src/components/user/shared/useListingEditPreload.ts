"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getListingById } from "@/lib/api/user/listings";

type Listing = NonNullable<Awaited<ReturnType<typeof getListingById>>>;
type Initialize = (listing: Listing) => void | Promise<void>;

/** Keep the editor closed until the current listing and its dependent fields are ready. */
export function useListingEditPreload(editId: string | undefined, onPayload: Initialize) {
    const initialize = useRef(onPayload);
    useEffect(() => { initialize.current = onPayload; }, [onPayload]);

    const [attempt, setAttempt] = useState(0);
    const request = useMemo(() => ({ editId, attempt }), [editId, attempt]);
    const [settled, setSettled] = useState<{ request: typeof request; failed: boolean }>();

    useEffect(() => {
        const id = request.editId;
        if (!id) return;
        let active = true;
        async function load(listingId: string) {
            try {
                const listing = await getListingById(listingId);
                if (!active) return;
                if (!listing) throw new Error("Listing unavailable");
                await initialize.current(listing);
                if (active) setSettled({ request, failed: false });
            } catch {
                if (active) setSettled({ request, failed: true });
            }
        }
        void load(id);
        return () => { active = false; };
    }, [request]);

    const current = settled?.request === request;
    return {
        isFetchingData: Boolean(editId && !current),
        retryLoad: current && settled.failed ? () => setAttempt(value => value + 1) : undefined,
    };
}
