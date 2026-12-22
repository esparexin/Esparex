"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@esparex/ui";
import type { PendingChange } from "./hooks/useCategoryDependents";

export function CategoryChangeDialog({ change, onClose }: { change: PendingChange; onClose: () => void }) {
    return (
        <AlertDialog open onOpenChange={open => { if (!open) onClose(); }}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Change {change.field}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {change.field === "category"
                            ? "This clears the brand, model, specifications, condition and working parts. Your description, title and photos will stay."
                            : "This clears your selected model. Your other details will stay."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void change.apply()}>
                        Change {change.field}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
