// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useSmartAlerts } from '@/hooks/useSmartAlerts';
import { mapAlertToListItem } from '@/hooks/smartAlertHelpers';
import { updateSmartAlert } from '@/lib/api/user/smartAlerts';

vi.mock('@/lib/api/user/savedSearches', () => ({ listSavedSearches: vi.fn() }));
vi.mock('@/lib/api/user/smartAlerts', () => ({
  fetchSmartAlertQuota: vi.fn(), updateSmartAlert: vi.fn(), createSmartAlert: vi.fn(),
}));
vi.mock('@/lib/feedback', () => ({ notify: { success: vi.fn() } }));

it('retains search criteria, zero prices and daily delivery through edit, failure and retry', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(document.createElement('div'));
  const criteria = { brand: 'Apple', model: 'iPhone 12', category: 'mobiles', minPrice: 0, maxPrice: 500,
    condition: 'used', state: 'Karnataka', location: 'Bengaluru' };
  const alert = mapAlertToListItem({ id: 'local', name: 'Local phones', criteria, frequency: 'daily', notificationChannels: ['email'] });
  let editor!: ReturnType<typeof useSmartAlerts>;
  function Probe() {
    const current = useSmartAlerts(false);
    useEffect(() => { editor = current; });
    return null;
  }
  try {
    await act(async () => root.render(createElement(Probe)));
    act(() => editor.handleEditAlert(alert));
    expect(editor.smartAlertForm).toMatchObject(criteria);
    vi.mocked(updateSmartAlert).mockRejectedValueOnce(new Error('Offline')).mockResolvedValue({ id: alert.id });
    await act(async () => { await Promise.all([editor.handleCreateAlert(), editor.handleCreateAlert()]); });
    expect(updateSmartAlert).toHaveBeenCalledTimes(1);
    expect(editor.smartAlertGlobalError).toBe('Offline');
    await act(async () => { await editor.handleCreateAlert(); });
    expect(updateSmartAlert).toHaveBeenCalledTimes(2);
    const patch = vi.mocked(updateSmartAlert).mock.calls[1]?.[1];
    if (!patch) throw new Error("Second edit request missing");
    expect(patch.criteria).toMatchObject(criteria);
    expect(patch.frequency).toBeUndefined();
    expect(patch.notificationChannels).toEqual(['email']);
    expect(editor.editingAlertId).toBeNull();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
