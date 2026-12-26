import React from 'react';
import { TextInput } from 'react-native';
import { act, create } from 'test-renderer';
import { AppInput } from '@esparex/mobile-ui';
jest.mock('lucide-react-native', () => ({}));

it('keeps the validation error, caller hint and disabled state together when editing', () => {
  const field = error => React.createElement(AppInput, {
    label: 'Title', value: 'Display', editable: false, error,
    accessibilityState: { busy: true }, accessibilityHint: 'Include model',
  });
  let tree;
  act(() => { tree = create(field('Too short')); });
  const input = () => tree.root.findByType(TextInput).props;
  expect(input().accessibilityHint).toContain('Too short');
  expect(input().accessibilityHint).toContain('Include model');
  expect(input().accessibilityState).toMatchObject({ disabled: true, busy: true });
  act(() => { tree.update(field()); });
  expect(input().accessibilityHint).toBe('Include model');
  expect(input().value).toBe('Display');
  act(() => tree.unmount());
});
