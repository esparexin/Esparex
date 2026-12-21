import React from 'react';
import { AppState } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { services } from '../../../../../bootstrap';
import { useCheckoutPayment } from '../useCheckoutPayment';

jest.mock('../../../../../bootstrap', () => ({
  services: { paymentService: { processCheckout: jest.fn() } },
}));

it('locks every plan until foreground confirmation and only then refreshes balances', async () => {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const checkout = jest.mocked(services.paymentService.processCheckout);
  checkout.mockResolvedValueOnce('PENDING').mockResolvedValueOnce('SUCCESS');
  const events = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, unmount } = renderHook(() => useCheckoutPayment('account'), { wrapper });
  await waitFor(() => expect(result.current.pending).toBe(true));
  expect(result.current.disabled).toBe(true);
  expect(invalidate).not.toHaveBeenCalled();
  act(() => {
    for (const [event, listener] of events.mock.calls) {
      if (event === 'change') listener('active');
    }
  });
  await waitFor(() => expect(checkout).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(result.current.data).toBe('SUCCESS'));
  expect(result.current.disabled).toBe(false);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['payment', 'wallet'] });
  expect(checkout).toHaveBeenLastCalledWith('account', undefined, true);
  unmount();
  events.mockRestore();
  client.clear();
});
