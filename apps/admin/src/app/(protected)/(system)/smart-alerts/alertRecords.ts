"use client";

export type AlertLog = {
    _id: string;
    alertId: string | { name?: string; criteria?: Record<string, unknown> };
    adId: string | { title: string; location?: string; price?: number };
    deliveredAt: string;
};

export type AlertItem = {
    _id?: string;
    id?: string;
    name?: string;
    userId: string;
    criteria?: Record<string, unknown>;
    isActive: boolean;
    expiresAt?: string;
    expiryWarningCount?: number;
    expiryWarningSentAt?: string;
};
