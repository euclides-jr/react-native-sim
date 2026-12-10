import React, { createContext, useContext, useState } from "react";
import { expect, jest, test } from "@jest/globals";
import {
  NativeModules,
  Pressable,
  Text,
  TurboModuleRegistry,
} from "react-native";
import type { TurboModule } from "react-native";
import { configure, render } from "react-native-sim-prototype/jest/runtime";

const factory = jest.fn(() => {
  let value = 0;

  return { next: () => ++value };
});

configure({ nativeModules: { Counter: factory } });

// Match Codegen's module-level lookup: no simulation or native state yet.
interface CounterSpec extends TurboModule {
  next(): number;
}

const counter = TurboModuleRegistry.getEnforcing<CounterSpec>("Counter");
const legacyCounter = NativeModules.Counter;
const Prefix = createContext("Count");

function Counter() {
  const [value, setValue] = useState(0);
  const prefix = useContext(Prefix);

  return (
    <>
      <Text>{`${prefix} ${value}`}</Text>
      <Pressable
        accessibilityLabel="Increment"
        onPress={() => setValue(counter.next())}
      />
    </>
  );
}

test("bootstrap lookup defers factories but does not permit import-time member access", () => {
  expect(factory).not.toHaveBeenCalled();
  expect(legacyCounter).toBe(counter);
  expect(() => counter.next).toThrow(/active simulation/);
  expect(TurboModuleRegistry.get("OptionalMissing")).toBeNull();
  expect(() => TurboModuleRegistry.getEnforcing("RequiredMissing")).toThrow(
    /RequiredMissing/,
  );
  expect(() => NativeModules.RequiredMissing).toThrow(/RequiredMissing/);
});

test("render applies a provider wrapper and each mount owns fresh native state", async () => {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <Prefix.Provider value="Wrapped">{children}</Prefix.Provider>;
  }

  const first = await render(<Counter />, { wrapper: Wrapper });
  const second = await render(<Counter />);

  await first.press("Increment");
  await first.press("Increment");
  first.visible("Wrapped 2");
  second.visible("Count 0");
  await second.press("Increment");
  second.visible("Count 1");
});

test("a render can override one adapter without changing defaults for another mount", async () => {
  const first = await render(<Counter />, {
    nativeModules: { Counter: () => ({ next: () => 99 }) },
  });
  const second = await render(<Counter />);

  await first.press("Increment");
  first.visible("Count 99");
  await second.press("Increment");
  second.visible("Count 1");
  expect(() => configure({})).toThrow(/before creating simulations/);
});

test("a wrapper failure is cleaned up and does not prevent the next render", async () => {
  const fired = jest.fn();

  function Broken(): never {
    setTimeout(fired, 0);
    throw new Error("Provider failed");
  }

  await expect(render(<Counter />, { wrapper: Broken })).rejects.toThrow(
    "Provider failed",
  );
  const app = await render(<Counter />);

  await app.press("Increment");
  await app.advanceTime(0);
  app.visible("Count 1");
  expect(fired).not.toHaveBeenCalled();
});

test("configure provides a default wrapper and validates factory registration", async () => {
  expect(() =>
    configure({ nativeModules: { Invalid: undefined as never } }),
  ).toThrow(/needs a factory/);

  function Wrapper({ children }: { children: React.ReactNode }) {
    return <Prefix.Provider value="Default">{children}</Prefix.Provider>;
  }

  configure({ nativeModules: { Counter: factory }, wrapper: Wrapper });
  const app = await render(<Counter />);

  await app.press("Increment");
  app.visible("Default 1");
});

test("cached spec handles cannot revive a module removed from active registrations", async () => {
  configure({});
  const app = await render(<Counter />);

  await expect(app.press("Increment")).rejects.toThrow(
    /Unsupported native module: Counter/,
  );
});
