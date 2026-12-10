const rootDir = require("node:path").resolve(__dirname, "../..");
const standard = {
  rootDir,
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
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-screens|react-native-safe-area-context|color(?:-string|-convert|-name)?|query-string|decode-uri-component|filter-obj|split-on-first|strict-uri-encode)/)",
  ],
};
const flow = "<rootDir>/experiments/rntl-v14/flow.test.tsx";

module.exports = {
  projects: [
    {
      ...standard,
      displayName: "standard",
      testMatch: [flow, "<rootDir>/experiments/rntl-v14/standard.test.tsx"],
    },
    {
      rootDir,
      displayName: "simulator",
      preset: "<rootDir>/src/jest/preset.cjs",
      testMatch: ["<rootDir>/experiments/rntl-v14/simulator.test.tsx"],
    },
    {
      ...standard,
      displayName: "minimal",
      resolver: "<rootDir>/experiments/rntl-v14/resolver.cjs",
      testMatch: [flow, "<rootDir>/experiments/rntl-v14/minimal.test.tsx"],
    },
  ],
};
