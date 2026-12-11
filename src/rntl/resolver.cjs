const nativeResolver = require("react-native/jest/resolver");

const bindings = new Map([
  [
    "react-native/Libraries/BatchedBridge/NativeModules",
    require.resolve("./native-modules.ts"),
  ],
  [
    "react-native/Libraries/TurboModule/TurboModuleRegistry",
    require.resolve("./turbo-module-registry.ts"),
  ],
]);

const facade = require.resolve("./platform.ts");

module.exports = function createPlatformResolver() {
  return (request, options) => {
    // Relative imports within RN still use the preset's native bridge mocks.
    // Package-qualified bindings are consistent for every importer in this project.
    if (request === "react-native") return facade;

    const binding = bindings.get(request.replace(/\.js$/, ""));

    return binding ?? nativeResolver(request, options);
  };
};
