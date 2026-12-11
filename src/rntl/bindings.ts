import type * as ReactNative from "react-native";
import { jest } from "@jest/globals";
import { createModuleHandle } from "../compat/native-modules.ts";
import { requireSimulation, simulationContext } from "../context.ts";
import {
  declaredNativeModuleNames,
  hasDeclaredNativeModule,
} from "../native-module-imports.ts";

export const reactNative = jest.requireActual<typeof ReactNative>(
  "react-native/index.js",
);

const handles = new Map<string, object>();

function activeRegistry() {
  const scope = simulationContext.getStore();

  scope?.ensureOpen();

  return scope?.device.modules;
}

function hasLegacyModule(key: string | symbol): boolean {
  const registry = activeRegistry();

  if (typeof key !== "string")
    return Object.hasOwn(reactNative.NativeModules, key);
  if (registry?.has(key)) return true;
  if (hasDeclaredNativeModule(key)) return registry === undefined;

  return Object.hasOwn(reactNative.NativeModules, key);
}

function getPresetModule(name: string) {
  const preset = reactNative.TurboModuleRegistry.get(name);
  const legacy = reactNative.NativeModules;

  // React Native's registry also reads inherited properties from the legacy table.
  if (!Object.hasOwn(legacy, name) && name in legacy && preset === legacy[name])
    return null;

  return preset;
}

function moduleHandle(name: string): object {
  if (!handles.has(name))
    handles.set(
      name,
      createModuleHandle(
        name,
        () => {
          const registry = activeRegistry();

          if (registry?.has(name) || hasDeclaredNativeModule(name))
            return requireSimulation().device.modules.get(name);

          return undefined;
        },
        () => {
          const preset = getPresetModule(name);

          if (!preset) throw new Error(`Unsupported native module: ${name}`);

          return preset;
        },
      ),
    );

  return handles.get(name)!;
}

function readLegacyModule(key: string | symbol) {
  if (!hasLegacyModule(key))
    throw new Error(`Unsupported native module: ${String(key)}`);

  if (typeof key !== "string")
    return Reflect.get(reactNative.NativeModules, key);
  const registry = activeRegistry();

  if (registry?.has(key)) registry.get(key);

  return moduleHandle(key);
}

export const NativeModules = new Proxy(Object.create(null), {
  get(_target, key) {
    if (typeof key !== "string")
      return Reflect.get(reactNative.NativeModules, key);

    return readLegacyModule(key);
  },
  has(_target, key) {
    return hasLegacyModule(key);
  },
  ownKeys() {
    const registry = activeRegistry();
    const keys = new Set(Reflect.ownKeys(reactNative.NativeModules));

    for (const name of registry?.names() ?? declaredNativeModuleNames())
      keys.add(name);

    return [...keys].filter(hasLegacyModule);
  },
  getOwnPropertyDescriptor(_target, key) {
    if (!hasLegacyModule(key)) return undefined;
    const preset = Reflect.getOwnPropertyDescriptor(
      reactNative.NativeModules,
      key,
    );

    return {
      configurable: true,
      enumerable: preset?.enumerable ?? true,
      get: () => readLegacyModule(key),
    };
  },
  set() {
    throw new Error("Register native modules through simulation options");
  },
  defineProperty() {
    return false;
  },
  deleteProperty() {
    return false;
  },
  preventExtensions() {
    return false;
  },
});

export const TurboModuleRegistry = {
  get<T extends ReactNative.TurboModule>(name: string): T | null {
    const registry = activeRegistry();

    if (registry?.has(name)) registry.get(name);
    else if (hasDeclaredNativeModule(name)) {
      if (registry) return null;
    } else if (!getPresetModule(name)) return null;

    return moduleHandle(name) as T;
  },
  getEnforcing<T extends ReactNative.TurboModule>(name: string): T {
    const module = TurboModuleRegistry.get<T>(name);

    if (!module) throw new Error(`Unsupported native module: ${name}`);

    return module;
  },
};
