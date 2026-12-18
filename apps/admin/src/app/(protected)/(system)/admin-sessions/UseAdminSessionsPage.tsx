"use client";
import { useEffect, useState } from "react";
import { type ColumnDef, StatusChip, Power } from "@esparex/ui";
import { useAdminSessions } from "@/hooks/useAdminSessions";
import type { AdminSessionItem } from "@/types/adminSession";
import { formatAppDateTime } from "@esparex/shared";

export function useAdminSessionsPage() {

    const {
        sessions,
        loading,
        isMutating,
        error,
        statusFilter,
        setStatusFilter,
        fetchSessions,
        handleRevokeSession
    } = useAdminSessions("active");

    const [revokingSession, setRevokingSession] = useState<AdminSessionItem | null>(null);

    useEffect(() => {
        void fetchSessions();
    }, [fetchSessions]);

    const onConfirmRevoke = async () => {
        if (!revokingSession) return;
        const result = await handleRevokeSession(revokingSession.id);
        if (result.success) {
            setRevokingSession(null);
        }
    };

    const columns: ColumnDef<AdminSessionItem>[] = [
        {
            header: "Admin",
            cell: (session) => {
                const admin = session.adminId && typeof session.adminId === "object" ? session.adminId : null;
                return (
                    <div>
                        <div className="font-semibold text-foreground">
                            {admin?.firstName ? `${admin.firstName} ${admin.lastName || ""}`.trim() : "Unknown admin"}
                        </div>
                        <div className="text-caption text-foreground-tertiary">{admin?.email || "-"}</div>
                    </div>
                );
            },
        },
        {
            header: "Session",
            cell: (session) => (
                <div className="space-y-1 text-caption text-foreground-secondary">
                    <div className="font-mono">{session.tokenId || session.id}</div>
                    <div>{session.ip || "Unknown IP"}</div>
                </div>
            ),
        },
        {
            header: "Device",
            cell: (session) => (
                <div className="max-w-[280px] truncate text-caption text-foreground-secondary">
                    {session.device || "Unknown device"}
                </div>
            ),
        },
        {
            header: "Status",
            cell: (session) => {
                const isRevoked = Boolean(session.revokedAt);
                const isExpired = !isRevoked && new Date(session.expiresAt).getTime() <= Date.now();
                const status = isRevoked ? "revoked" : isExpired ? "expired" : "active";
                return <StatusChip status={status} />;
            },
        },
        {
            header: "Created",
            cell: (session) => formatAppDateTime(session.createdAt),
        },
        {
            header: "Expires",
            cell: (session) => formatAppDateTime(session.expiresAt),
        },
        {
            header: "Actions",
            cell: (session) => (
                <button
                    type="button"
                    disabled={Boolean(session.revokedAt) || isMutating}
                    onClick={() => setRevokingSession(session)}
                    className="inline-flex items-center gap-1 rounded-md border border-warning/20 px-2 py-1 text-caption font-medium text-warning-dark hover:bg-warning/10 disabled:opacity-50"
                >
                    <Power size={12} /> Revoke
                </button>
            ),
        },
    ];

    return {
        sessions, loading, isMutating, error, statusFilter, setStatusFilter, revokingSession,
        setRevokingSession, onConfirmRevoke, columns,
    };
}
