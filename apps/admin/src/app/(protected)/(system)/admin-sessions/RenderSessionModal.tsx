"use client";
import { Button, AlertTriangle, Loader2 } from "@esparex/ui";
import { CatalogModal } from "@/components/catalog/CatalogModal";
import { useAdminSessionsPage } from './UseAdminSessionsPage';

export function renderSessionModal(adminSessionsPageState: ReturnType<typeof useAdminSessionsPage>) {
    const { isMutating, revokingSession, setRevokingSession, onConfirmRevoke } = adminSessionsPageState;
    return (
        <CatalogModal
            isOpen={!!revokingSession}
            onClose={() => !isMutating && setRevokingSession(null)}
            title="Revoke Admin Session"
        >
            <div className="p-6 space-y-4">
                <div className="flex items-start gap-4 p-4 bg-warning/10 rounded-xl border border-warning/20">
                    <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-body font-bold text-warning-dark">Security Warning</h3>
                        <p className="mt-1 text-body text-warning-dark leading-relaxed">
                            Revoking this session will immediately disconnect the administrator.
                            They will need to log in again to regain access.
                        </p>
                        {revokingSession && (
                            <div className="mt-3 text-tiny font-mono text-warning-dark bg-warning/10 p-2 rounded border border-warning/20">
                                IP: {revokingSession.ip || "Unknown"} <br/>
                                ID: {revokingSession.id}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isMutating}
                        onClick={() => setRevokingSession(null)}
                    >
                        Cancel
                    </Button>
                    <button
                        type="button"
                        disabled={isMutating}
                        onClick={onConfirmRevoke}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-warning text-white text-body font-bold hover:bg-warning-dark transition-all disabled:opacity-70 shadow-sm cursor-pointer"
                    >
                        {isMutating ? (
                            <><Loader2 size={16} className="animate-spin" /> Revoking...</>
                        ) : (
                            "Confirm Revocation"
                        )}
                    </button>
                </div>
            </div>
        </CatalogModal>
    );
}
