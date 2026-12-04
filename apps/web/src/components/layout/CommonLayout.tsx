"use client";

import { ReactNode, Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { BottomBarProvider } from '@/context/BottomBarContext';
import { RouteScrollReset } from '@/components/common/RouteScrollReset';
import { Footer } from '@/components/common/Footer';
import { BusinessPostFAB } from '@/components/layout/BusinessPostFAB';
import { UserAppProviders } from '@/components/providers/UserAppProviders';
import { HeaderWrapper } from '@/app/HeaderWrapper';
import { ClientChromeLoader } from '@/components/layout/ClientChromeLoader';

import { PageLayout } from '@esparex/ui';
import { isWizardPathname } from '@/lib/routeUtils';
import { getMobileChromePolicy } from '@/lib/mobile/chromePolicy';

interface CommonLayoutProps {
    children: ReactNode;
    initialHasAuthCookie?: boolean;
    suspenseHeader?: boolean;
    currentYear?: number;
}

const MAIN_CONTENT_ID = 'main-content';

/**
 * CommonLayout unified structure for both public and private pages.
 * Handles providers, header/footer, and basic page shell.
 */
export function CommonLayout({
    children,
    initialHasAuthCookie = false,
    suspenseHeader = true,
    currentYear,
}: CommonLayoutProps) {
    const activeYear = currentYear ?? new Date().getUTCFullYear();
    const pathname = usePathname();
    const isWizardRoute = isWizardPathname(pathname);
    const chromePolicy = getMobileChromePolicy(pathname);

    const header = suspenseHeader ? (
        <Suspense fallback={null}>
            <HeaderWrapper />
        </Suspense>
    ) : (
        <HeaderWrapper />
    );

    return (
        <UserAppProviders initialHasAuthCookie={initialHasAuthCookie}>
            <BottomBarProvider>
                <PageLayout
                    variant={isWizardRoute ? "fullscreen" : "default"}
                    header={isWizardRoute ? undefined : header}
                    footer={isWizardRoute ? undefined : <Footer currentYear={activeYear} />}
                    mainId={MAIN_CONTENT_ID}
                    hasCompactHeader={!chromePolicy.showMobileSearch}
                >
                    <ClientChromeLoader apiUnavailable={false} />
                    <Suspense fallback={null}>
                        <RouteScrollReset />
                    </Suspense>

                    {children}

                    {!isWizardRoute && <BusinessPostFAB />}
                </PageLayout>
            </BottomBarProvider>
        </UserAppProviders>
    );
}
