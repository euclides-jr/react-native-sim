const ReactNative = require("react-native");
const {
  default: deepNativeModules,
} = require("react-native/Libraries/BatchedBridge/NativeModules.js");
const deepRegistry = require("react-native/Libraries/TurboModule/TurboModuleRegistry");

module.exports = {
  ReactNative,
  deepNativeModules,
  deepRegistry,
  spec: ReactNative.TurboModuleRegistry.getEnforcing("BindingCounter"),
};
