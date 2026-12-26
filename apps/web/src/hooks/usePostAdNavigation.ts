import { focusSheetTrigger } from '@/hooks/useVisualViewport';
import { useBackendStatus } from '@/context/BackendStatusContext';
import { usePostAdModal } from '@/context/PostAdModalContext';
import { notify } from "@/lib/feedback";
import { useRouter } from 'next/navigation';
import { getPageRoute, type UserPage } from '@/lib/routeUtils';
import { useCallback } from 'react';

interface UsePostAdNavigationProps {
    navigateTo?: (page: UserPage) => void;
    isLoggedIn?: boolean;
    onShowLogin?: (callbackUrl?: string) => void;
}

export function usePostAdNavigation(
    { navigateTo, isLoggedIn, onShowLogin }: UsePostAdNavigationProps = {}
) {
    const { isBackendUp } = useBackendStatus();
    const { openPostAd } = usePostAdModal();
    const router = useRouter();

    const handlePostAdClick = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!isBackendUp) {
            notify.error('Service temporarily unavailable. Please try again later.');
            return;
        }

        if (!isLoggedIn && onShowLogin) {
            onShowLogin(getPageRoute('post-ad'));
            return;
        }

        if (openPostAd) {
            if (e) focusSheetTrigger(e);
            openPostAd();
            return;
        }

        const targetPage: UserPage = 'post-ad';

        if (navigateTo) {
            navigateTo(targetPage);
            return;
        }

        void router.push(getPageRoute(targetPage));
    }, [isBackendUp, isLoggedIn, onShowLogin, openPostAd, navigateTo, router]);

    return {
        isBackendUp,
        handlePostAdClick
    };
}
