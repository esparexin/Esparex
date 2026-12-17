export type ReportQueueItem = {
    id: string;
    reportId: string;
    reason: string;
    status: string;
    reportedAt?: string;
    reportCount: number;
    isAutoHidden?: boolean;
    ad?: {
        title?: string;
        sellerId?: string;
        status?: string;
    };
};

export const normalizeReportItem = (raw: Record<string, unknown>): ReportQueueItem => ({
    id: String(raw.id || raw._id || ""),
    reportId: String(raw.reportId || raw._id || ""),
    reason: String(raw.reason || "Report"),
    status: String(raw.status || "open"),
    reportedAt: typeof raw.reportedAt === "string" ? raw.reportedAt : undefined,
    reportCount: typeof raw.reportCount === "number" ? raw.reportCount : 0,
    isAutoHidden: Boolean(raw.isAutoHidden),
    ad:
        raw.ad && typeof raw.ad === "object"
            ? {
                  title: typeof (raw.ad as Record<string, unknown>).title === "string" ? String((raw.ad as Record<string, unknown>).title) : undefined,
                  sellerId:
                      typeof (raw.ad as Record<string, unknown>).sellerId === "string"
                          ? String((raw.ad as Record<string, unknown>).sellerId)
                          : undefined,
                  status:
                      typeof (raw.ad as Record<string, unknown>).status === "string"
                          ? String((raw.ad as Record<string, unknown>).status)
                          : undefined,
              }
            : undefined,
});
