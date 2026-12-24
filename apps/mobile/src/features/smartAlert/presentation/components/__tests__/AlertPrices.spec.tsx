import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { QueryProvider } from '../../../../../providers/QueryProvider';
import { CreateSmartAlertModal } from '../CreateSmartAlertModal';

jest.mock('../../../../../bootstrap', () => ({ services: {} }));
jest.mock('lucide-react-native', () => ({ X: require('react-native').View }));

it('rechecks the price range when either endpoint changes', () => {
  const view = render(<CreateSmartAlertModal visible onClose={jest.fn()} />, { wrapper: QueryProvider });
  const min = view.getByLabelText('Minimum price input');
  const max = view.getByLabelText('Maximum price input');
  fireEvent.changeText(min, '500');
  fireEvent.changeText(max, '400');
  expect(view.queryByText(/Maximum price must/)).toBeNull();
  fireEvent(max, 'blur');
  expect(view.getByText(/Maximum price must/)).toBeTruthy();
  fireEvent.changeText(min, '300');
  expect(view.queryByText(/Maximum price must/)).toBeNull();
});
