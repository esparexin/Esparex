module.exports = {
  maxWorkers: 1,
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/src/__tests__/setup.ts'],
  testMatch: ['**/__tests__/**/*.spec.ts'],
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
  moduleNameMapper: {
    '^uuid$': '<rootDir>/__mocks__/uuid.js',
    '^bullmq$': '<rootDir>/__mocks__/bullmq.ts',
    '^@core/(.*)$': '<rootDir>/src/$1',
    '^@esparex/core/(.*)$': '<rootDir>/src/$1',
    '^@shared/(.*)$': '<rootDir>/../shared/src/$1',
    '^@shared$': '<rootDir>/../shared/src/index.ts',
    '^@esparex/shared/(.*)$': '<rootDir>/../shared/src/$1',
    '^@esparex/shared$': '<rootDir>/../shared/src/index.ts',
    '^@esparex/contracts$': '<rootDir>/../packages/contracts/src/index.ts',
    '^@esparex/contracts/(.*)$': '<rootDir>/../packages/contracts/src/$1'
  },
  transform: {
    '^.+\\.tsx?$|/node_modules/.+\\.jsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.test.json'
    }]
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(sanitize-html|htmlparser2|domhandler|domelementtype|domutils|dom-serializer|entities|escape-string-regexp|parse5)/)'
  ],
  coverageThreshold: {
    global: {
      branches: 40,
      functions: 50,
      lines: 50,
      statements: 50
    }
  }
};
