module.exports = {
  testEnvironment: './jest.environment.cjs',
  testEnvironmentOptions: {
    url: 'http://localhost/',
    customExportConditions: [''],
  },
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.js'],
  transform: {
    '^.+\\.[mc]?[jt]sx?$': 'babel-jest',
  },
  transformIgnorePatterns: [
    '[\\\\/]node_modules[\\\\/](?!(msw|@msw|@mswjs|until-async|outvariant|strict-event-emitter|headers-polyfill|@open-draft|is-node-process|rettime|path-to-regexp|cookie|tough-cookie|statuses|graphql)[\\\\/])',
  ],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/main.jsx',
    '!src/mocks/browser.js',
    '!src/setupTests.js',
    '!src/**/*.test.{js,jsx}',
  ],
  coverageThreshold: {
    global: {
      statements: 60,
      functions: 60,
      lines: 60,
    },
  },
};
