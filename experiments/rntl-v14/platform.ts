import type * as ReactNative from "react-native";
import { jest } from "@jest/globals";
import {
  NativeModules,
  TurboModuleRegistry,
} from "../../src/compat/native-modules.ts";
import { BackHandler } from "../../src/compat/back-handler.ts";
import { Linking } from "../../src/compat/linking.ts";

// The RN preset's resolver permits this explicit entry and preserves its mocks.
const native = jest.requireActual<typeof ReactNative>("react-native/index.js");
const descriptors = Object.getOwnPropertyDescriptors(native);

Object.assign(descriptors, {
  NativeModules: { value: NativeModules, enumerable: true },
  TurboModuleRegistry: { value: TurboModuleRegistry, enumerable: true },
  BackHandler: { value: BackHandler, enumerable: true },
  Linking: { value: Linking, enumerable: true },
});

module.exports = Object.defineProperties({}, descriptors);
