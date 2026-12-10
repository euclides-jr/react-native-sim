const reactNative = {
  preset: "react-native",
  transform: {
    "^.+\\.(js|ts|tsx)$": [
      "babel-jest",
      {
        babelrc: false,
        configFile: false,
        presets: ["module:@react-native/babel-preset"],
      },
    ],
  },
};

module.exports = {
  testTimeout: 20000,
  projects: [
    {
      ...reactNative,
      displayName: "rntl",
      resolver: "<rootDir>/rntl-resolver.cjs",
      transformIgnorePatterns: [
        "node_modules/(?!((jest-)?react-native|react-native-sim-prototype|@react-native(-community)?|@react-navigation|react-native-screens|react-native-safe-area-context|color(?:-string|-convert|-name)?|query-string|decode-uri-component|filter-obj|split-on-first|strict-uri-encode)/)",
      ],
      testMatch: ["<rootDir>/jest/**/*.test.tsx"],
    },
    {
      displayName: "loader",
      preset: "react-native-sim-prototype/jest",
      testMatch: ["<rootDir>/jest/loading.test.cjs"],
    },
    {
      displayName: "ordinary",
      testEnvironment: "node",
      testMatch: ["<rootDir>/jest-ordinary/**/*.test.cjs"],
    },
    {
      ...reactNative,
      displayName: "react-native",
      setupFilesAfterEnv: ["<rootDir>/jest-rn/setup.cjs"],
      testMatch: ["<rootDir>/jest-rn/**/*.test.cjs"],
    },
  ],
};
