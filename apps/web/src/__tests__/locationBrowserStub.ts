import { vi } from "vitest";

type PermissionStateLike = PermissionState | "unknown";

export const stubBrowser = (params?: {
    permissionState?: PermissionStateLike;
    geolocation?: {
        getCurrentPosition: ReturnType<typeof vi.fn>;
    };
}) => {
    const geolocation = params?.geolocation ?? {
        getCurrentPosition: vi.fn((_success: Function, error: Function) => {
            if (params?.permissionState === "denied") {
                error({ code: 1 });
            }
        }),
    };

    vi.stubGlobal("window", {
        isSecureContext: true,
        location: { hostname: "localhost" },
    });
    vi.stubGlobal("navigator", {
        geolocation,
        permissions: {
            query: vi.fn().mockResolvedValue({
                state: params?.permissionState ?? "granted",
            }),
        },
    });

    return geolocation;
};
