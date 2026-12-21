"use client";
import { useBackgroundPathname } from "@/context/PostAdModalContext";

import { BottomActionsBar } from "@/components/BottomActionsBar";
import { StatusBannerHost } from "@/components/common/StatusBannerHost";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";
import { isWizardPathname } from "@/lib/routeUtils";

interface ClientChromeLoaderProps {
    apiUnavailable?: boolean;
}

export function ClientChromeLoader({ apiUnavailable = false }: ClientChromeLoaderProps) {
    const pathname = useBackgroundPathname();
    const policy = getMobileChromePolicy(pathname);

    return (
        <>
            <StatusBannerHost
                apiUnavailable={apiUnavailable}
                hasCompactHeader={!policy.showMobileSearch}
                hideHeader={isWizardPathname(pathname)}
            />
            <BottomActionsBar enabled={policy.showBottomActionsBar} />
        </>
    );
}
