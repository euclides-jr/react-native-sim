import React, { useEffect, useState } from "react";
import { describe, expect, jest, test } from "@jest/globals";
import { FlatList, Pressable, Text, View } from "react-native";
import {
  mount,
  createSimulator,
} from "react-native-sim-prototype/jest/runtime";

describe("installed Jest runtime", () => {
  test("rejects a second isolated renderer/runtime instead of splitting timer context", async () => {
    await expect(
      jest.isolateModulesAsync(async () => {
        await import("react-native-sim-prototype/jest/runtime");
      }),
    ).rejects.toThrow(/module reset\/isolation is unsupported/);
  });
  test("transforms static TSX imports and dispatches awaited updates", async () => {
    const changed = jest.fn();

    function Counter() {
      const [count, setCount] = useState(0);

      return (
        <View>
          <Text>{`Count ${count}`}</Text>
          <Pressable
            accessibilityLabel="Increment"
            onPress={() => {
              changed();
              setCount((value) => value + 1);
            }}
          />
        </View>
      );
    }

    const app = await mount(<Counter />);

    await app.press("Increment");
    expect(app.visible("Count 1").type).toBe("Text");
    expect(changed).toHaveBeenCalledTimes(1);
  });

  test("owns app timers without consuming host timers", async () => {
    function Delayed() {
      const [status, setStatus] = useState("waiting");

      useEffect(() => {
        const timer = setTimeout(() => setStatus("ready"), 20);

        return () => clearTimeout(timer);
      }, []);

      return <Text>{status}</Text>;
    }

    const app = await mount(<Delayed />);

    await new Promise<void>((resolve) => setImmediate(resolve));
    app.visible("waiting");
    await app.advanceTime(19);
    app.visible("waiting");
    await app.advanceTime(1);
    app.visible("ready");
  });

  test("rejects both Jest timer implementations with app-clock guidance", async () => {
    expect(() => jest.useFakeTimers()).toThrow(/app.advanceTime/);
    expect(() => jest.useFakeTimers({ legacyFakeTimers: true })).toThrow(
      /app.advanceTime/,
    );
    jest.useRealTimers();
    const changed = jest.fn();
    const simulator = createSimulator();
    const app = await simulator.mount(<Text>clock</Text>);

    simulator.run(() => setTimeout(changed, 10));
    expect(changed).not.toHaveBeenCalled();
    await app.advanceTime(10);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  test("a missing required native module rejects and cleans up a failed mount", async () => {
    const simulator = createSimulator();
    const { TurboModuleRegistry } = await import("react-native");

    function Missing() {
      TurboModuleRegistry.getEnforcing("MissingConsumerModule");

      return null;
    }

    await expect(simulator.mount(<Missing />)).rejects.toThrow(
      /MissingConsumerModule/,
    );
    await expect(simulator.mount(<Text>retry</Text>)).rejects.toThrow();
  });

  test("FlatList renders rows through the Jest adapter", async () => {
    const app = await mount(
      <FlatList
        testID="list"
        data={[{ id: "one", title: "First row" }]}
        renderItem={({ item }) => <Text>{item.title}</Text>}
      />,
    );

    app.expectPresent({ text: "First row", within: { testID: "list" } });
  });
});
