// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { useFavoriteAd } from '@/hooks/listings/useFavoriteAd';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { getSavedAds, saveAd, unsaveAd } from '@/lib/api/user/users';

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ status: 'authenticated', user: { id: 'buyer' } }),
  useAuthStatus: () => ({ status: 'authenticated' }),
}));
vi.mock('@/context/AuthModalContext', () => ({ useAuthModal: () => ({ showLogin: vi.fn() }) }));
vi.mock('@/lib/api/user/users', () => ({ getSavedAds: vi.fn(), saveAd: vi.fn(), unsaveAd: vi.fn() }));
vi.mock('@/lib/feedback', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/haptics', () => ({ haptics: { toggle: vi.fn() } }));

it.each([true, false])('serializes favorite taps and allows retry after failure, saved=%s', async saved => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const client = new QueryClient();
  const root = createRoot(document.createElement('div'));
  const original = saved ? [{ id: '42', title: 'Screen' }] : [];
  client.setQueryData(queryKeys.ads.saved(), original);
  const request = vi.mocked(saved ? unsaveAd : saveAd);
  request.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  let first!: ReturnType<typeof useFavoriteAd>;
  let second!: ReturnType<typeof useFavoriteAd>;
  function Cards() {
    const a = useFavoriteAd('42', saved);
    const b = useFavoriteAd(42, saved);
    useEffect(() => { first = a; second = b; }, [a, b]);
    return null;
  }
  try {
    await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(Cards))));
    await act(async () => { await Promise.all([first.toggleSave('42'), second.toggleSave(42)]); });
    expect(getSavedAds).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(queryKeys.ads.saved())).toEqual(original);
    await act(async () => first.toggleSave('42'));
    expect(request).toHaveBeenCalledTimes(2);
    if (saved) expect(client.getQueryData(queryKeys.ads.saved())).toEqual([]);
  } finally {
    act(() => root.unmount());
    client.clear();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  }
});
