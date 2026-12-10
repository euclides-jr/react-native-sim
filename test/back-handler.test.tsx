import React, { useCallback, useEffect } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { BackHandler, Pressable } from "react-native";
import { mount } from "../src/runtime.tsx";
import { NavigationContainer, useFocusEffect } from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";

type GuardRoutes = { Home: undefined; Guard: undefined };

const Stack = createNativeStackNavigator<GuardRoutes>();

test("focused application back overrides consume events and unsubscribe on blur or unmount", async () => {
  let intercepted = 0;
  let cleanedUp = 0;

  function Home({ navigation }: NativeStackScreenProps<GuardRoutes, "Home">) {
    return (
      <Pressable
        accessibilityLabel="Open guard"
        onPress={() => navigation.navigate("Guard")}
      />
    );
  }

  function Guard({ navigation }: NativeStackScreenProps<GuardRoutes, "Guard">) {
    useFocusEffect(
      useCallback(() => {
        const subscription = BackHandler.addEventListener(
          "hardwareBackPress",
          () => {
            intercepted++;

            return true;
          },
        );

        return () => {
          subscription.remove();
          cleanedUp++;
        };
      }, []),
    );

    return (
      <Pressable
        accessibilityLabel="Leave guard"
        onPress={() => navigation.goBack()}
      />
    );
  }

  const app = await mount(
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: "none",
          gestureEnabled: false,
        }}
      >
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="Guard" component={Guard} />
      </Stack.Navigator>
    </NavigationContainer>,
  );

  try {
    await app.press("Open guard");
    assert.equal(await app.back(), true);
    app.visible("Leave guard");
    assert.equal(intercepted, 1);
    await app.press("Leave guard");
    assert.equal(cleanedUp, 1);
    assert.equal(await app.back(), false);
    assert.equal(intercepted, 1);
    await app.press("Open guard");
  } finally {
    await app.close();
  }

  assert.equal(cleanedUp, 2);
});

test("back dispatch runs newest first, deduplicates, stops when handled, and honors removal", async () => {
  const calls: string[] = [];
  let removeBlocker = () => {};

  let removeNewest = () => {};

  function App() {
    useEffect(() => {
      const oldest = BackHandler.addEventListener("hardwareBackPress", () => {
        calls.push("oldest");

        return false;
      });
      const blocker = BackHandler.addEventListener("hardwareBackPress", () => {
        calls.push("blocker");

        return true;
      });
      const handler = () => {
        calls.push("newest");

        return false;
      };

      const newest = BackHandler.addEventListener("hardwareBackPress", handler);
      const duplicate = BackHandler.addEventListener(
        "hardwareBackPress",
        handler,
      );

      removeBlocker = () => {
        blocker.remove();
        blocker.remove();
      };

      removeNewest = () => duplicate.remove();

      return () => {
        oldest.remove();
        blocker.remove();
        newest.remove();
        duplicate.remove();
      };
    }, []);

    return (
      <>
        <Pressable
          accessibilityLabel="Remove blocker"
          onPress={() => removeBlocker()}
        />
        <Pressable
          accessibilityLabel="Remove newest"
          onPress={() => removeNewest()}
        />
      </>
    );
  }

  const app = await mount(<App />);

  try {
    assert.equal(await app.back(), true);
    assert.deepEqual(calls.splice(0), ["newest", "blocker"]);
    await app.press("Remove blocker");
    assert.equal(await app.back(), false);
    assert.deepEqual(calls.splice(0), ["newest", "oldest"]);
    await app.press("Remove newest");
    assert.equal(await app.back(), false);
    assert.deepEqual(calls, ["oldest"]);
  } finally {
    await app.close();
  }
});

test("a back handler can remove an earlier subscription during dispatch", async () => {
  let earlierCalls = 0;

  function App() {
    useEffect(() => {
      const earlier = BackHandler.addEventListener("hardwareBackPress", () => {
        earlierCalls++;

        return true;
      });
      const later = BackHandler.addEventListener("hardwareBackPress", () => {
        earlier.remove();

        return false;
      });

      return () => {
        earlier.remove();
        later.remove();
      };
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    assert.equal(await app.back(), false);
    assert.equal(earlierCalls, 0);
  } finally {
    await app.close();
  }
});

test("back handler errors propagate without closing the app", async () => {
  let shouldThrow = true;

  function App() {
    useEffect(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (shouldThrow) {
            shouldThrow = false;
            throw new Error("handler failed");
          }

          return true;
        },
      );

      return () => subscription.remove();
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    await assert.rejects(app.back(), /handler failed/);
    assert.equal(await app.back(), true);
  } finally {
    await app.close();
  }
});

test("unremoved handlers do not leak to another mount and closing is idempotent", async () => {
  let calls = 0;

  function App() {
    useEffect(() => {
      BackHandler.addEventListener("hardwareBackPress", () => {
        calls++;

        return true;
      });
    }, []);

    return null;
  }

  const first = await mount(<App />);

  await first.close();
  await first.close();
  const second = await mount(<></>);

  try {
    assert.equal(await second.back(), false);
    assert.equal(calls, 0);
    await assert.rejects(first.back(), /App is closed/);
  } finally {
    await second.close();
  }
});
