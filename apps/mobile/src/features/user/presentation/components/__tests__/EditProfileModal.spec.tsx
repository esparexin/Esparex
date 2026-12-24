import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { EditProfileModal } from '../EditProfileModal';

jest.mock('lucide-react-native', () => ({ X: require('react-native').View }));

it('validates an optional profile email without clearing the name', () => {
  const save = jest.fn();
  const view = render(<EditProfileModal visible isSaving={false} onClose={jest.fn()} onSave={save} />);
  fireEvent.changeText(view.getByLabelText('Full Name input'), 'Demo Seller');
  const email = view.getByLabelText('Email Address input');
  fireEvent.changeText(email, 'seller@');
  expect(view.queryByText(/valid email/i)).toBeNull();
  fireEvent(email, 'blur');
  expect(view.getByText(/valid email/i)).toBeTruthy();
  fireEvent.press(view.getByText('Save Changes'));
  expect(save).not.toHaveBeenCalled();
  fireEvent.changeText(email, '');
  expect(view.queryByText(/valid email/i)).toBeNull();
  fireEvent.press(view.getByText('Save Changes'));
  expect(save).toHaveBeenCalledWith({ name: 'Demo Seller', email: undefined });
});
