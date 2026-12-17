jest.mock('@react-navigation/native', () => ({
  useNavigation: jest.fn(),
}));

jest.mock('../../../../../navigation/navigationRef', () => ({
  navigate: jest.fn(),
}));

jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: () => View,
    }
  );
});

export { TermsAndPrivacyScreen } from '../TermsAndPrivacyScreen';
