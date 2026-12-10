import type * as StorageFixture from "../../examples/native-module-app.tsx";
import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { expect, jest, test } from "@jest/globals";
import {
  BackHandler,
  Linking,
  NativeModules,
  Platform,
  Text,
  TurboModuleRegistry,
} from "react-native";
import { render, screen, userEvent } from "@testing-library/react-native/pure";
import { toBeVisible } from "@testing-library/react-native/matchers";
import { withSimulation } from "../../src/index.ts";

expect.extend({ toBeVisible });

test("reuses cached native specs and isolates storage across single-root RNTL runs", async () => {
  function storage() {
    const values = new Map([["name", "initial"]]);

    return {
      getItem: (key: string) =>
        new Promise<string | null>((resolve) => {
          setTimeout(() => resolve(values.get(key) ?? null), 50);
        }),
      setItem: (value: string, key: string) => {
        values.set(key, value);
      },
      inspect: () => values.get("name"),
    };
  }

  for (const shouldSave of [true, false]) {
    await withSimulation(
      { nativeModules: { NativeStorage: storage } },
      async ({ advanceTime }) => {
        const { NativeModuleApp } = jest.requireActual<typeof StorageFixture>(
          "../../examples/native-module-app.tsx",
        );

        expect(TurboModuleRegistry.get("Missing")).toBeNull();
        expect(() => TurboModuleRegistry.getEnforcing("Missing")).toThrow(
          /Unsupported native module/,
        );
        expect(() => NativeModules.Missing).toThrow(
          /Unsupported native module/,
        );
        expect(() => NativeModules.NativeStorage.unknown()).toThrow(
          /Unsupported native method/,
        );
        expect(NativeModules.NativeStorage.inspect()).toBe("initial");

        await render(<NativeModuleApp />);
        const user = userEvent.setup({ advanceTimers: advanceTime });

        if (shouldSave) {
          await user.press(screen.getByLabelText("Save"));
          expect(NativeModules.NativeStorage.inspect()).toBe("saved");
        }

        await user.press(screen.getByLabelText("Load"));
        expect(screen.getByText("loading")).toBeVisible();
        await advanceTime(50);
        expect(
          screen.getByText(shouldSave ? "saved" : "initial"),
        ).toBeVisible();
      },
    );
  }

  expect(() => screen.getByText("initial")).toThrow(/render/i);
});

test("scoped URL and hardware back update an RNTL root and cleanup runs inside scope", async () => {
  const cleanupURLs: (string | null)[] = [];

  function Probe() {
    const [label, setLabel] = useState("Waiting");

    useEffect(() => {
      void Linking.getInitialURL().then((url) => setLabel(url ?? "No URL"));
      const link = Linking.addEventListener("url", async ({ url }) => {
        await Promise.resolve();
        setLabel(url);
      });
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        setLabel("Back");

        return true;
      });

      return () => {
        link.remove();
        back.remove();
        void Linking.getInitialURL().then((url) => cleanupURLs.push(url));
      };
    }, []);

    return <Text>{label}</Text>;
  }

  await withSimulation(
    { initialURL: "example://first" },
    async ({ back, deliverURL }) => {
      await render(<Probe />);
      expect(await screen.findByText("example://first")).toBeVisible();
      await deliverURL("example://second");
      expect(screen.getByText("example://second")).toBeVisible();
      expect(await back()).toBe(true);
      expect(screen.getByText("Back")).toBeVisible();
      expect(Platform.OS).toBe("ios");
    },
  );

  expect(cleanupURLs).toEqual(["example://first"]);
  await withSimulation({}, async ({ back }) => {
    expect(await back()).toBe(false);
  });
});

test("uses scoped links through React Navigation's public linking options", async () => {
  const Stack = createNativeStackNavigator<{
    Home: undefined;
    Detail: { id: string };
  }>();

  await withSimulation(
    { initialURL: "experiment://item/first" },
    async ({ deliverURL }) => {
      await render(
        <NavigationContainer
          linking={{
            prefixes: ["experiment://"],
            config: {
              initialRouteName: "Home",
              screens: { Home: "home", Detail: "item/:id" },
            },
            getInitialURL: () => Linking.getInitialURL(),
            subscribe(listener) {
              const subscription = Linking.addEventListener("url", ({ url }) =>
                listener(url),
              );

              return () => subscription.remove();
            },
          }}
        >
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: "none",
              gestureEnabled: false,
            }}
          >
            <Stack.Screen name="Home">{() => <Text>Home</Text>}</Stack.Screen>
            <Stack.Screen name="Detail">
              {({ route }) => <Text>{`Item ${route.params.id}`}</Text>}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>,
      );

      expect(await screen.findByText("Item first")).toBeVisible();
      await deliverURL("experiment://item/second");
      expect(screen.getByText("Item second")).toBeVisible();
    },
  );
});
