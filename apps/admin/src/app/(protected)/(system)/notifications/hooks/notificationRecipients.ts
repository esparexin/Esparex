"use client";

export type NotificationRecipient = {
    id: string;
    label: string;
    email?: string;
    mobile?: string;
};

export const normalizeRecipient = (raw: Record<string, unknown>): NotificationRecipient | null => {
    const id = typeof raw.id === "string" ? raw.id : typeof raw._id === "string" ? raw._id : "";
    if (!id) return null;

    const name =
        typeof raw.name === "string" && raw.name.trim()
            ? raw.name.trim()
            : [raw.firstName, raw.lastName]
                  .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
                  .join(" ")
                  .trim();
    const email = typeof raw.email === "string" ? raw.email : undefined;
    const mobile = typeof raw.mobile === "string" ? raw.mobile : undefined;

    return {
        id,
        label: name || email || mobile || id,
        email,
        mobile,
    };
};
