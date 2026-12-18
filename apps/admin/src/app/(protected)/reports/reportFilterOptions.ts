"use client";
import { LIFECYCLE_STATUS, REPORT_STATUS } from "@esparex/contracts";

export const REPORT_STATUS_OPTIONS = [
    { value: "all", label: "All Reports" },
    { value: REPORT_STATUS.OPEN, label: "Open" },
    { value: REPORT_STATUS.PENDING, label: "Pending" },
    { value: REPORT_STATUS.REVIEWED, label: "Reviewed" },
    { value: REPORT_STATUS.RESOLVED, label: "Resolved" },
    { value: REPORT_STATUS.DISMISSED, label: "Dismissed" },
];

export const AD_STATUS_OPTIONS = [
    { value: "all", label: "All Ad Statuses" },
    { value: LIFECYCLE_STATUS.LIVE, label: "Live / Active" },
    { value: LIFECYCLE_STATUS.EXPIRED, label: "Expired" },
    { value: LIFECYCLE_STATUS.DEACTIVATED, label: "Deactivated" },
    { value: LIFECYCLE_STATUS.REJECTED, label: "Rejected" },
    { value: LIFECYCLE_STATUS.PENDING, label: "Pending Moderation" },
];
