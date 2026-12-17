"use client";

import { AlertCircle } from "@esparex/ui";

export function AiAvailabilityNotice() {
    return (
        <div className="flex items-start sm:items-center gap-2 py-2.5 px-3 mb-6 rounded-lg bg-warning/10 border border-warning/30 text-warning-dark dark:text-warning text-body">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-warning-dark dark:text-warning" />
            <span>
                <strong className="font-semibold text-warning-dark dark:text-warning">AI assistance is temporarily unavailable.</strong> <span className="opacity-90">Continue entering your listing manually.</span>
            </span>
        </div>
    );
}
