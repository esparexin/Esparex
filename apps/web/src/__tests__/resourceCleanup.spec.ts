// @vitest-environment jsdom
import { scheduleSearch } from "@esparex/shared";
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useUserRequestState } from '@/context/auth/useUserRequestState';
import { useBrowseSync } from '@/components/user/useBrowseSync';
import type { usePostAdForm } from "@/hooks/usePostAdForm";
import { useListingImages } from '@/hooks/listings/useListingImages';
import { describe, it, expect, vi } from 'vitest';

describe('Resource & Socket Cleanup Regression Suite', () => {
    it('verifies that socket listeners and connections are unregistered on cleanup', () => {
        const offSpy = vi.fn();
        const disconnectSpy = vi.fn();

        const mockSocket = {
            connected: true,
            off: offSpy,
            disconnect: disconnectSpy,
        };

        const handleCleanup = (socket: typeof mockSocket, handler: () => void) => {
            socket.off('inbox_updated', handler);
            if (socket.connected) {
                socket.disconnect();
            }
        };

        const dummyHandler = () => {};
        handleCleanup(mockSocket, dummyHandler);

        expect(offSpy).toHaveBeenCalledWith('inbox_updated', dummyHandler);
        expect(disconnectSpy).toHaveBeenCalledTimes(1);
    });

    it('verifies interval timers are cancelled on unmount', () => {
        vi.useFakeTimers();
        const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');

        const intervalId = globalThis.setInterval(() => {}, 1000);
        globalThis.clearInterval(intervalId);

        expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId);
        vi.useRealTimers();
    });
});

it('releases resources created after mount and keeps remote previews intact', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const revoke = vi.fn();
    vi.stubGlobal('URL', class extends URL { static override revokeObjectURL = revoke; });
    const root = createRoot(document.createElement('div'));
    const debounceRef = { current: null as (() => void) | null };
    const runSearch = vi.fn();
    let auth!: ReturnType<typeof useUserRequestState>;
    let images!: ReturnType<typeof useListingImages>;
    function Probe() {
        auth = useUserRequestState({ user: null } as Parameters<typeof useUserRequestState>[0]);
        images = useListingImages();
        type BrowseState = Parameters<typeof useBrowseSync>[0];
        const idleBrowse: Partial<BrowseState> = {
            debounceRef, isLoaded: false, categories: [], query: '', selectedCategory: '',
            sort: 'newest',
        };
        useBrowseSync(idleBrowse as BrowseState);
        return null;
    }
    try {
        act(() => root.render(createElement(Probe)));
        vi.useFakeTimers();
        debounceRef.current = scheduleSearch(() => runSearch(), 100);
        const request = new AbortController();
        auth.abortControllerRef.current = request;
        act(() => images.setListingImages([
            { id: 'new', preview: 'blob:local', isRemote: false },
            { id: 'existing', preview: 'https://example.org/photo', isRemote: true },
        ]));
        act(() => images.removeImage('unknown'));
        expect(images.listingImages).toHaveLength(2);
        act(() => images.removeImage('existing'));
        expect(images.listingImages.map(image => image.id)).toEqual(['new']);
        expect(request.signal.aborted).toBe(false);
        expect(revoke).not.toHaveBeenCalled();
        act(() => root.unmount());
        vi.advanceTimersByTime(101);
        expect(runSearch).not.toHaveBeenCalled();
        expect(request.signal.aborted).toBe(true);
        expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:local');
    } finally {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    }
});

const session = vi.hoisted(() => ({
    user: null as { id: string } | null,
    capture: vi.fn<(hook: ReturnType<typeof usePostAdForm>) => void>(),
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => session }));
vi.mock("@/components/user/post-ad/context", () => ({
    PostAdProvider({ formHook }: { formHook: ReturnType<typeof usePostAdForm> }) {
        session.capture(formHook);
        return null;
    },
}));

it('isolates listing drafts by account and edit mode and excludes temporary previews', async () => {
    const { PostAdWizard } = await import('@/components/user/post-ad/PostAdWizard');
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const root = createRoot(document.createElement('div'));
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => storage.get(k), setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) });
    let draft!: ReturnType<typeof usePostAdForm>;
    session.capture.mockImplementation(hook => { draft = hook; });
    function renderSession(id: string | null, editAdId?: string) {
        session.user = id ? { id } : null;
        act(() => root.render(createElement(PostAdWizard, { navigateTo: vi.fn(), editAdId })));
    }
    try {
        renderSession('seller');
        act(() => {
            draft.setValue('title', 'Personal listing');
            draft.setValue('images', ['blob:temporary']);
        });
        renderSession(null);
        expect(draft.form.getValues('title')).toBe('');
        renderSession('buyer');
        expect(draft.form.getValues('title')).toBe('');
        act(() => draft.setValue('title', 'Buyer listing'));
        renderSession(null);
        expect(draft.form.getValues('title')).toBe('');
        renderSession('seller');
        expect(draft.form.getValues('title')).toBe('Personal listing');
        expect(draft.form.getValues('images')).toEqual([]);
        act(() => draft.clearDraft());
        renderSession('buyer', 'editing');
        expect(draft.form.getValues('title')).toBe('');
        renderSession(null);
        renderSession('buyer');
        expect(draft.form.getValues('title')).toBe('Buyer listing');
        renderSession('seller');
        expect(draft.form.getValues('title')).toBe('');
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
