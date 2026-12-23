module.exports = {
  maxWorkers: 1,
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|css-select|css-what|domutils|domhandler|domelementtype|dom-serializer|entities|boolbase|nth-check)'
  ],
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: {
    '^expo-modules-core.*$': '<rootDir>/__mocks__/expo-modules-core-refs.js',
    '^expo-image$': '<rootDir>/__mocks__/expo-image.js',
    '^react-native-razorpay$': '<rootDir>/__mocks__/react-native-razorpay.js',
    '^test-renderer$': 'react-test-renderer'
  }
};
