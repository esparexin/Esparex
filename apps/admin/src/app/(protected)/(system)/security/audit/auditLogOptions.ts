"use client";

export const ACTION_OPTIONS = [
    { value: "all", label: "Every Action" },
    { value: "LOGIN", label: "Logins" },
    { value: "ADJUST_WALLET", label: "Wallet Changes" },
    { value: "LISTING_APPROVE", label: "Ad Approvals" },
    { value: "LISTING_REJECT", label: "Ad Rejections" },
    { value: "APPROVE_BUSINESS", label: "Business Approvals" },
    { value: "REJECT_BUSINESS", label: "Business Rejections" },
    { value: "BAN_USER", label: "User Bans" },
    { value: "UPDATE_SYSTEM_CONFIG", label: "Config Changes" },
    { value: "expiry_warning_sent", label: "Expiry Warnings" },
    { value: "automated_expiry", label: "Automated Expirations" },
];

export const TARGET_TYPE_OPTIONS = [
    { value: "all", label: "All Target Types" },
    { value: "Ad", label: "Ad" },
    { value: "Business", label: "Business" },
    { value: "SmartAlert", label: "Smart Alert" },
    { value: "ExpiryWarning", label: "Expiry Warning" },
    { value: "SpotlightPromotion", label: "Spotlight Promotion" },
    { value: "User", label: "User" },
    { value: "System", label: "System" },
];
