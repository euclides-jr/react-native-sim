import { NativeModules, reactNative, TurboModuleRegistry } from "./bindings.ts";
import { BackHandler } from "../compat/back-handler.ts";
import { Linking } from "../compat/linking.ts";

const descriptors = Object.getOwnPropertyDescriptors(reactNative);

Object.assign(descriptors, {
  NativeModules: { value: NativeModules, enumerable: true },
  TurboModuleRegistry: { value: TurboModuleRegistry, enumerable: true },
  BackHandler: { value: BackHandler, enumerable: true },
  Linking: { value: Linking, enumerable: true },
});

module.exports = Object.defineProperties({}, descriptors);
