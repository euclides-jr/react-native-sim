module.exports = {
  rootDir: "..",
  preset: require.resolve("../src/jest/preset.cjs"),
  testMatch: ["<rootDir>/test/jest/**/*.test.tsx"],
  // Internal contracts also exercise the consumer app source. Use one React
  // instance even though that app has its own separate dependency installation.
  moduleNameMapper: {
    "^react$": require.resolve("react"),
    "^react/jsx-runtime$": require.resolve("react/jsx-runtime"),
    "^react/jsx-dev-runtime$": require.resolve("react/jsx-dev-runtime"),
  },
};
