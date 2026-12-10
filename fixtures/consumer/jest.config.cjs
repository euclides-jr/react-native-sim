module.exports = {
  projects: [
    {
      displayName: "simulator",
      preset: "react-native-sim-prototype/jest",
      setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
      testMatch: ["<rootDir>/jest/**/*.test.{tsx,cjs}"],
    },
    {
      displayName: "ordinary",
      testEnvironment: "node",
      testMatch: ["<rootDir>/jest-ordinary/**/*.test.cjs"],
    },
    {
      displayName: "react-native",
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
      setupFilesAfterEnv: ["<rootDir>/jest-rn/setup.cjs"],
      testMatch: ["<rootDir>/jest-rn/**/*.test.cjs"],
    },
  ],
};
