// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useAdminSearchRequest } from '../hooks/useAdminQuerySync';

it('debounces typing, cancels obsolete work and immediately applies filters', () => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const root = createRoot(document.createElement('div'));
    const first = vi.fn<(signal: AbortSignal) => void>();
    const filtered = vi.fn<(signal: AbortSignal) => void>();
    function Probe({ term, load }: { term: string; load: typeof first }) {
        useAdminSearchRequest(term, load);
        return null;
    }
    const show = (term: string, load = first) => act(() => root.render(createElement(Probe, { term, load })));
    try {
        show('');
        expect(first).toHaveBeenCalledTimes(1);
        show('a');
        expect(first.mock.calls[0]?.[0].aborted).toBe(true);
        show('ab');
        act(() => { vi.advanceTimersByTime(299); });
        expect(first).toHaveBeenCalledTimes(1);
        act(() => { vi.advanceTimersByTime(1); });
        expect(first).toHaveBeenCalledTimes(2);
        show('ab', filtered);
        expect(first.mock.calls[1]?.[0].aborted).toBe(true);
        expect(filtered).toHaveBeenCalledTimes(1);
        show('abc', filtered);
    } finally {
        act(() => root.unmount());
        vi.runAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    }
    expect(filtered).toHaveBeenCalledTimes(1);
});
