import React from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { NativeModules, TurboModuleRegistry, Text } from "react-native";
import type { TurboModule } from "react-native";
import { createSimulator, mount } from "../src/runtime.tsx";

type Counter = TurboModule & {
  version: string;
  count: number;
  increment(): number;
};

test("native modules are lazy, preserve method this, and share legacy/Turbo instances within a scope", async () => {
  let created = 0;
  const simulator = createSimulator({
    nativeModules: {
      Counter: () => {
        created++;

        return {
          version: "fixture",
          count: 0,
          increment() {
            return ++this.count;
          },
        };
      },
    },
  });

  try {
    assert.equal(created, 0);
    simulator.run(() => {
      assert.equal(TurboModuleRegistry.get("OptionalMissing"), null);
      assert.equal(created, 0);
      const { getEnforcing } = TurboModuleRegistry;
      const counter = getEnforcing<Counter>("Counter");

      assert.equal(counter, NativeModules.Counter);
      assert.equal(counter.version, "fixture");
      assert.equal(counter.increment(), 1);
      assert.equal(NativeModules.Counter.increment(), 2);
      assert.equal(counter.count, 2);
      assert.equal(created, 1);
    });
  } finally {
    await simulator.close();
  }

  assert.throws(
    () => simulator.run(() => NativeModules.Counter),
    /App is closed/,
  );
  await assert.rejects(simulator.mount(<></>), /App is closed/);
});

test("required modules, missing methods, mutation, and lookups without context fail explicitly", async () => {
  assert.throws(() => NativeModules.Unknown, /active simulation/);
  const simulator = createSimulator({
    nativeModules: { Counter: () => ({ increment: () => 1 }) },
  });

  try {
    simulator.run(() => {
      assert.throws(
        () => NativeModules.Unknown,
        /Unsupported native module: Unknown/,
      );
      assert.throws(
        () => TurboModuleRegistry.getEnforcing("Unknown"),
        /Unsupported native module: Unknown/,
      );
      assert.throws(() => NativeModules.Counter.missing(), /Counter.missing/);
      assert.throws(() => {
        NativeModules.Counter = {};
      }, /simulation options/);
      assert.throws(() => {
        NativeModules.Counter.increment = () => 4;
      }, /simulation options/);
      assert.equal(NativeModules.Counter.increment(), 1);
    });
  } finally {
    await simulator.close();
  }
});

test("invalid factories cannot silently manufacture a usable native module", async () => {
  assert.throws(
    () => createSimulator({ nativeModules: { Invalid: {} as any } }),
    /needs a factory/,
  );
  const simulator = createSimulator({
    nativeModules: { Invalid: () => Promise.resolve({}) as any },
  });

  try {
    assert.throws(
      () => simulator.run(() => NativeModules.Invalid),
      /synchronous object/,
    );
  } finally {
    await simulator.close();
  }
});

test("circular module factories fail explicitly and a failed factory is not cached", async () => {
  let attempts = 0;
  const simulator = createSimulator({
    nativeModules: {
      Circular: () => NativeModules.Circular,
      Retry: () => {
        if (attempts++ === 0) throw new Error("factory failed");

        return { value: "recovered" };
      },
    },
  });

  try {
    simulator.run(() => {
      assert.throws(
        () => NativeModules.Circular,
        /Circular native module initialization: Circular/,
      );
      assert.throws(() => NativeModules.Retry, /factory failed/);
      assert.equal(NativeModules.Retry.value, "recovered");
    });
  } finally {
    await simulator.close();
  }
});

test("mount options register modules for render-time consumers and required misses reject mounting", async () => {
  function App() {
    return <Text>{NativeModules.Greeting.value}</Text>;
  }

  await assert.rejects(mount(<App />), /Unsupported native module: Greeting/);
  const app = await mount(<App />, {
    nativeModules: { Greeting: () => ({ value: "registered" }) },
  });

  try {
    app.visible("registered");
  } finally {
    await app.close();
  }
});

test("cached public-import native specs use the calling app's registry and virtual clock", async () => {
  const storage = (initial: string) => () => {
    let value = initial;

    return {
      getItem: () =>
        new Promise((resolve) => setTimeout(() => resolve(value), 50)),
      setItem: (next: string) => {
        value = next;
      },
    };
  };

  const firstSimulator = createSimulator({
    nativeModules: { NativeStorage: storage("first") },
  });
  const secondSimulator = createSimulator({
    nativeModules: { NativeStorage: storage("second") },
  });

  try {
    const { NativeModuleApp } = await firstSimulator.run(
      () => import("../examples/native-module-app.tsx"),
    );
    // The ESM spec is cached after its first import. Its handle must not retain
    // the first registry when a different app calls it.
    const first = await firstSimulator.mount(<NativeModuleApp />);
    const second = await secondSimulator.mount(<NativeModuleApp />);

    await first.press("Load");
    await second.press("Load");
    first.visible("loading");
    second.visible("loading");
    await first.advanceTime(49);
    first.visible("loading");
    await first.advanceTime(1);
    first.visible("first");
    second.visible("loading");
    await second.advanceTime(50);
    second.visible("second");
    await first.press("Save");
    await first.press("Load");
    await first.runAllTimers();
    first.visible("saved");
    second.visible("second");
    await first.close();
    await second.press("Load");
    await second.runAllTimers();
    second.visible("second");
  } finally {
    await firstSimulator.close();
    await secondSimulator.close();
  }
});

test("cached native method functions resolve instances at invocation and reject changed shapes", async () => {
  const first = createSimulator({
    nativeModules: { Example: () => ({ read: () => "first" }) },
  });
  const second = createSimulator({
    nativeModules: { Example: () => ({ read: () => "second" }) },
  });
  const invalid = createSimulator({
    nativeModules: { Example: () => ({ read: 42 }) },
  });

  try {
    const read = first.run(() => NativeModules.Example.read);

    assert.equal(second.run(read), "second");
    assert.throws(
      () => invalid.run(read),
      /Unsupported native method: Example.read/,
    );
  } finally {
    await first.close();
    await second.close();
    await invalid.close();
  }
});
