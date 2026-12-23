import { fontSizePx } from '@esparex/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    fontSize: fontSizePx('body-lg'),
  },
});
