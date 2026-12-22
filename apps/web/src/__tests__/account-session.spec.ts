// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { useAuthActions } from '@/context/useAuthActions';
import { useAuthSession } from '@/context/useAuthSession';
import { AUTH_SESSION_STORAGE_KEY, getDevUser } from '@/context/auth/authHelpers';
import { authApi } from '@/lib/api/auth';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/lib/api/client', () => ({ apiClient: { checkHealth: async () => true } }));
vi.mock('@/lib/api/auth', () => ({ authApi: { me: vi.fn(), logout: vi.fn() } }));

let session: ReturnType<typeof useAuthSession>;
let actions: ReturnType<typeof useAuthActions>;
function Account() {
  const state = useAuthSession({ children: null, initialHasAuthCookie: true });
  const handlers = useAuthActions(state);
  useEffect(() => {
    session = state;
    actions = handlers;
  }, [state, handlers]);
  return null;
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it.each(['logout', 'profile update'])('ignores delayed session restoration after %s', async action => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('localStorage', window.sessionStorage);
  localStorage.clear();
  const root = createRoot(document.createElement('div'));
  const prior = getDevUser();
  const current = { ...prior, name: 'Updated name' };
  type Response = Awaited<ReturnType<typeof authApi.me>>;
  let finish!: (result: Response) => void;
  vi.mocked(authApi.me).mockReturnValueOnce(new Promise<Response>(resolve => { finish = resolve; }));
  try {
    await act(async () => root.render(createElement(Account)));
    expect(authApi.me).toHaveBeenCalledTimes(1);
    if (action === 'logout') await act(async () => actions.logout());
    else act(() => actions.updateUser(current));
    await act(async () => finish({ success: true, user: prior }));
    expect(session.user).toEqual(action === 'logout' ? null : current);
    expect(session.status).toBe(action === 'logout' ? 'unauthenticated' : 'authenticated');
    expect(localStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBe(action === 'logout' ? null : '1');
  } finally {
    act(() => root.unmount());
  }
});
