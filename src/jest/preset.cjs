module.exports = {
  testEnvironment: require.resolve("./environment.cjs"),
  resolver: require.resolve("./resolver.cjs"),
  setupFilesAfterEnv: [require.resolve("./setup.cjs")],
  transform: {
    "\\.[cm]?[jt]sx?$": require.resolve("./transformer.cjs"),
    "\\.(png|jpe?g|gif|webp)$": require.resolve("./asset-transformer.cjs"),
  },
  transformIgnorePatterns: [
    "/node_modules/(?!react-native-sim-prototype/|@react-navigation/|@react-native/|react-native-safe-area-context/|react-native-screens/|color(?:-string|-convert|-name)?/|query-string/|decode-uri-component/|filter-obj/|split-on-first/|strict-uri-encode/)",
  ],
};
