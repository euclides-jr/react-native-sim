module.exports = {
  projects: [
    {
      displayName: "simulator",
      preset: "react-native-sim-prototype/jest",
      testMatch: ["<rootDir>/jest/**/*.test.tsx"],
    },
    {
      displayName: "ordinary",
      testEnvironment: "node",
      testMatch: ["<rootDir>/jest-ordinary/**/*.test.cjs"],
    },
  ],
};
