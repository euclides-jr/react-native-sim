import type * as ReactNative from "react-native";
import { expect, jest, test } from "@jest/globals";
import {
  BackHandler,
  Linking,
  NativeEventEmitter,
  NativeModules,
  Text,
  TurboModuleRegistry,
} from "react-native";
import {
  declareNativeModuleImports,
  withSimulation,
} from "react-native-sim-prototype";
import type * as AppSpec from "../app/bindings/spec.ts";
import type { Counter } from "../app/bindings/spec.ts";

type Dependency = {
  ReactNative: typeof ReactNative;
  deepNativeModules: typeof NativeModules;
  deepRegistry: typeof TurboModuleRegistry;
  spec: Counter;
};

test("application and installed dependency share bindings before and during independent scopes", async () => {
  declareNativeModuleImports(["BindingCounter"]);
  const dependency = jest.requireActual<Dependency>(
    "sim-entry-exports/bindings",
  );
  const actual = jest.requireActual<typeof ReactNative>(
    "react-native/index.js",
  );

  expect(dependency.ReactNative.NativeModules).toBe(NativeModules);
  expect(dependency.ReactNative.TurboModuleRegistry).toBe(TurboModuleRegistry);
  expect(dependency.ReactNative.BackHandler).toBe(BackHandler);
  expect(dependency.ReactNative.Linking).toBe(Linking);
  expect(dependency.deepNativeModules).toBe(NativeModules);
  expect(dependency.deepRegistry.get).toBe(TurboModuleRegistry.get);
  expect(dependency.deepRegistry.getEnforcing).toBe(
    TurboModuleRegistry.getEnforcing,
  );
  expect(NativeEventEmitter).toBe(actual.NativeEventEmitter);
  expect(Text).toBe(actual.Text);
  expect(dependency.ReactNative.Dimensions.get("window")).toEqual(
    actual.NativeModules.DeviceInfo.getConstants().Dimensions.window,
  );
  expect(NativeModules.DeviceInfo.getConstants()).toEqual(
    actual.NativeModules.DeviceInfo.getConstants(),
  );
  expect(TurboModuleRegistry.get("MissingBindingProbe")).toBeNull();
  expect(() => dependency.spec.read()).toThrow(/active simulation/);
  expect(() => NativeModules.MissingBindingProbe).toThrow(
    /Unsupported native module/,
  );

  await withSimulation({}, async () => {
    expect(dependency.deepRegistry.get("BindingCounter")).toBeNull();
    expect(() => dependency.spec.read()).toThrow(/Unsupported native module/);
  });

  let cachedRead: (() => number) | undefined;

  for (const initial of [10, 20]) {
    const factory = jest.fn(() => {
      let count = initial;

      return { read: () => count, increment: () => ++count };
    });

    await withSimulation(
      { nativeModules: { BindingCounter: factory } },
      async () => {
        expect(factory).not.toHaveBeenCalled();
        const { default: app } = jest.requireActual<typeof AppSpec>(
          "../app/bindings/spec.ts",
        );

        expect(app).toBe(dependency.spec);
        expect(app).toBe(dependency.deepNativeModules.BindingCounter);
        expect(app).toBe(dependency.deepRegistry.get("BindingCounter"));
        expect(app).toBe(NativeModules.BindingCounter);
        cachedRead ??= app.read;
        expect(cachedRead()).toBe(initial);
        expect(dependency.spec.increment()).toBe(initial + 1);
        expect(cachedRead()).toBe(initial + 1);
        expect(factory).toHaveBeenCalledTimes(1);
      },
    );
  }

  expect(() => cachedRead?.()).toThrow(/active simulation/);
});

test("preset modules support feature detection and cached handles use later overrides", async () => {
  declareNativeModuleImports(["BindingCounter"]);
  const dependency = jest.requireActual<Dependency>(
    "sim-entry-exports/bindings",
  );
  const legacy = dependency.deepNativeModules;
  const cached = legacy.DeviceInfo;
  const cachedGetConstants = cached.getConstants;
  const fromRegistry = dependency.deepRegistry.getEnforcing(
    "DeviceInfo",
  ) as ReactNative.TurboModule & {
    getConstants(): unknown;
  };
  const preset = cachedGetConstants();

  expect(fromRegistry).toBe(cached);
  expect("getConstants" in cached).toBe(true);
  expect(Object.keys(cached)).toContain("getConstants");
  expect(cached.MissingBindingProbe).toBeUndefined();
  expect("DeviceInfo" in legacy).toBe(true);
  expect(Object.hasOwn(legacy, "DeviceInfo")).toBe(true);
  expect(Object.keys(legacy)).toContain("DeviceInfo");
  expect({ ...legacy }.DeviceInfo).toBe(cached);
  expect("MissingBindingProbe" in legacy).toBe(false);

  const getConstants = () => ({ marker: "scoped" });

  await withSimulation(
    {
      nativeModules: {
        DeviceInfo: () => ({ getConstants }),
        ExtraBinding: () => ({}),
      },
    },
    async () => {
      expect("ExtraBinding" in legacy).toBe(true);
      expect(Object.keys(legacy)).toContain("ExtraBinding");
      expect(cachedGetConstants()).toEqual({ marker: "scoped" });
      expect(fromRegistry.getConstants()).toEqual({ marker: "scoped" });
      expect(legacy.DeviceInfo).toBe(cached);
    },
  );

  const inheritedGetter = jest.fn(() => {
    throw new Error("Inherited getter was invoked");
  });
  const prototype = Object.defineProperty({}, "getConstants", {
    get: inheritedGetter,
  });

  await withSimulation(
    { nativeModules: { DeviceInfo: () => Object.create(prototype) } },
    async () => {
      expect("getConstants" in cached).toBe(false);
      expect("toString" in cached).toBe(false);
      expect(() => cachedGetConstants()).toThrow(
        "Unsupported native method: DeviceInfo.getConstants",
      );
      expect(inheritedGetter).not.toHaveBeenCalled();
    },
  );

  expect("ExtraBinding" in legacy).toBe(false);
  expect(cachedGetConstants()).toEqual(preset);
});

test("preset native method mocks retain Jest controls and dispatch to scoped overrides", async () => {
  declareNativeModuleImports(["BindingCounter"]);
  const dependency = jest.requireActual<Dependency>(
    "sim-entry-exports/bindings",
  );
  const reload = jest.mocked(dependency.deepNativeModules.DevSettings.reload);
  const presetReload = jest.requireActual<typeof ReactNative>(
    "react-native/index.js",
  ).NativeModules.DevSettings.reload;
  const presetImplementation = jest.fn();
  const scopedImplementation = jest.fn();
  const temporaryImplementation = jest.fn();
  const scopedReload = jest.fn(scopedImplementation).mockName("scoped reload");
  const { withImplementation, getMockImplementation, getMockName } = reload;

  const configuredReload = reload.mockImplementationOnce(presetImplementation);

  configuredReload();
  expect(reload).toHaveBeenCalled();
  expect(presetImplementation).toHaveBeenCalledTimes(1);

  await withSimulation(
    { nativeModules: { DevSettings: () => ({ reload: scopedReload }) } },
    async () => {
      configuredReload();
      expect(reload.mock).toBe(scopedReload.mock);
      expect(getMockImplementation()).toBe(scopedImplementation);
      expect(getMockName()).toBe("scoped reload");

      withImplementation(temporaryImplementation, () => {
        configuredReload();
        expect(temporaryImplementation).toHaveBeenCalledTimes(1);
      });

      configuredReload();
      expect(scopedImplementation).toHaveBeenCalledTimes(2);
    },
  );

  expect(reload.mock).toBe(presetReload.mock);
});

test("the preset registry rejects inherited legacy table names", async () => {
  for (const name of ["toString", "constructor", "__proto__"]) {
    expect(TurboModuleRegistry.get(name)).toBeNull();
    expect(() => TurboModuleRegistry.getEnforcing(name)).toThrow(
      /Unsupported native module/,
    );
  }

  const read = () => "registered";
  const nativeModules = Object.fromEntries([["constructor", () => ({ read })]]);

  await withSimulation({ nativeModules }, async () => {
    const module = TurboModuleRegistry.getEnforcing<
      ReactNative.TurboModule & { read(): string }
    >("constructor");

    expect(module.read()).toBe("registered");
  });
});

test("each simulation device owns its clock, subscriptions, and native modules", async () => {
  const calls: string[] = [];
  const nativeModules = {
    DeviceCounter: () => {
      let count = 0;

      return { increment: () => ++count };
    },
  };
  const closedDevice = await withSimulation(
    { initialURL: "sample://first", nativeModules },
    async ({ device, back, deliverURL, advanceTime }) => {
      expect(device).toEqual({ back, deliverURL, advanceTime });
      expect(await Linking.getInitialURL()).toBe("sample://first");
      expect(NativeModules.DeviceCounter.increment()).toBe(1);

      BackHandler.addEventListener("hardwareBackPress", () => {
        calls.push("back");

        return true;
      });
      Linking.addEventListener("url", ({ url }) => calls.push(url));
      setTimeout(() => calls.push("first timer"), 5);
      setTimeout(() => calls.push("second timer"), 5);
      setTimeout(() => calls.push("discarded timer"), 20);

      expect(await device.back()).toBe(true);
      await device.deliverURL("sample://event");
      await device.advanceTime(5);

      return device;
    },
  );

  await withSimulation({ nativeModules }, async ({ device }) => {
    expect(device).not.toBe(closedDevice);
    await expect(closedDevice.back()).rejects.toThrow("App is closed");
    await expect(closedDevice.deliverURL("sample://closed")).rejects.toThrow(
      "App is closed",
    );
    await expect(closedDevice.advanceTime(20)).rejects.toThrow("App is closed");
    expect(await Linking.getInitialURL()).toBeNull();
    expect(NativeModules.DeviceCounter.increment()).toBe(1);
    expect(await device.back()).toBe(false);
    await device.deliverURL("sample://second");
    await device.advanceTime(20);
  });

  expect(calls).toEqual([
    "back",
    "sample://event",
    "first timer",
    "second timer",
  ]);
});
