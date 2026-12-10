import React, { useState } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Pressable, Text } from "react-native";
import { Screen, ScreenContainer, ScreenStackItem } from "react-native-screens";
import { mount } from "../src/runtime.tsx";

test("screen activity hides descendants without unmounting local state", async () => {
  function Counter() {
    const [count, setCount] = useState(0);

    return (
      <>
        <Text>{`Count ${count}`}</Text>
        <Pressable
          accessibilityLabel="Increment"
          onPress={() => setCount((value) => value + 1)}
        />
      </>
    );
  }

  function App() {
    const [active, setActive] = useState(true);

    return (
      <>
        <Pressable
          accessibilityLabel="Toggle"
          onPress={() => setActive((value) => !value)}
        />
        <ScreenContainer>
          <Screen activityState={active ? 2 : 0}>
            <Counter />
          </Screen>
        </ScreenContainer>
      </>
    );
  }

  const app = await mount(<App />);

  try {
    await app.press("Increment");
    app.visible("Count 1");
    await app.press("Toggle");
    assert.throws(() => app.visible("Count 1"), /found 0/);
    await assert.rejects(app.press("Increment"), /found 0/);
    await app.press("Toggle");
    app.visible("Count 1");
  } finally {
    await app.close();
  }
});

test("transitioning screen content stays mounted and accessibility hiding still wins", async () => {
  const app = await mount(
    <ScreenContainer>
      <Screen activityState={1}>
        <Text>Transitioning</Text>
      </Screen>
      <Screen activityState={2} aria-hidden>
        <Text>Accessibility hidden</Text>
      </Screen>
    </ScreenContainer>,
  );

  try {
    app.visible("Transitioning");
    assert.throws(() => app.visible("Accessibility hidden"), /found 0/);
  } finally {
    await app.close();
  }
});

test("native headers, transitions, modal presentation, gestures, and freezing reject explicitly", async () => {
  const base = {
    screenId: "route",
    headerConfig: { hidden: true },
    stackAnimation: "none" as const,
    stackPresentation: "push" as const,
  };

  await assert.rejects(
    mount(<ScreenStackItem {...base} headerConfig={{ hidden: false }} />),
    /Native headers/,
  );
  await assert.rejects(
    mount(<ScreenStackItem {...base} stackAnimation="default" />),
    /Native transitions/,
  );
  await assert.rejects(
    mount(<ScreenStackItem {...base} stackPresentation="modal" />),
    /Modal screen/,
  );
  await assert.rejects(
    mount(<ScreenStackItem {...base} gestureEnabled />),
    /Native screen gestures/,
  );
  await assert.rejects(mount(<Screen freezeOnBlur />), /Screen freezing/);
});
