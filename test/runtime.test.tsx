import React, { useEffect, useState } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryEngine } from "../src/engine.ts";
import {
  mount,
  Text,
  TextInput,
  Pressable,
  ViewHost,
} from "../src/runtime.tsx";

test("text queries combine nested text and preserve explicit labels", async () => {
  const app = await mount(
    <>
      <Text>
        Hello <Text>world</Text> {42}
      </Text>
      <Text accessibilityLabel="Greeting">
        Good <Text>morning</Text>
      </Text>
      <Text>
        Visible<Text hidden>secret</Text>
        <Text accessibilityElementsHidden>private</Text> content
      </Text>
    </>,
  );

  try {
    assert.equal(app.visible("Hello world 42").type, "Text");
    assert.equal(app.visible("Greeting").type, "Text");
    assert.throws(() => app.visible("Good morning"), /found 0/);
    assert.equal(app.visible("Visible content").type, "Text");
    assert.throws(() => app.visible("secret"), /found 0/);
    assert.throws(() => app.visible("private"), /found 0/);
  } finally {
    await app.close();
  }
});

test("read-only inputs reject typing without calling the change handler", async () => {
  let changes = 0;
  const app = await mount(
    <TextInput
      accessibilityLabel="Email"
      editable={false}
      onChangeText={() => changes++}
    />,
  );

  try {
    await assert.rejects(app.type("Email", "new@example.com"), /Read-only/);
    assert.equal(changes, 0);
  } finally {
    await app.close();
  }
});

test("disabled, hidden and unsupported interactions reject without calling handlers", async () => {
  let presses = 0;
  const onPress = () => presses++;
  const app = await mount(
    <>
      <Pressable accessibilityLabel="Disabled" disabled onPress={onPress} />
      <Pressable
        accessibilityLabel="Accessibility disabled"
        accessibilityState={{ disabled: true }}
        onPress={onPress}
      />
      <ViewHost hidden>
        <Pressable accessibilityLabel="Hidden" onPress={onPress} />
      </ViewHost>
      <Pressable accessibilityLabel="Unsupported" />
    </>,
  );

  try {
    await assert.rejects(app.press("Disabled"), /Disabled/);
    await assert.rejects(app.press("Accessibility disabled"), /Disabled/);
    await assert.rejects(app.press("Hidden"), /found 0/);
    await assert.rejects(app.press("Unsupported"), /Unsupported interaction/);
    assert.equal(presses, 0);
  } finally {
    await app.close();
  }
});

test("interactions flush React state and effects; closing cleans up and resets the engine", async () => {
  let cleanedUp = false;

  function Form() {
    const [value, setValue] = useState("initial");

    useEffect(
      () => () => {
        cleanedUp = true;
      },
      [],
    );

    return (
      <>
        <TextInput accessibilityLabel="Input" onChangeText={setValue} />
        <Text>{value}</Text>
        <Pressable
          accessibilityLabel="Reset"
          onPress={async () => {
            await Promise.resolve();
            setValue("reset");
          }}
        />
      </>
    );
  }

  const engine = new MemoryEngine();
  const app = await mount(<Form />, engine);

  try {
    app.visible("initial");
    await app.type("Input", "changed");
    app.visible("changed");
    assert.throws(() => app.visible("initial"), /found 0/);
    await app.press("Reset");
    app.visible("reset");
  } finally {
    await app.close();
  }

  assert.equal(cleanedUp, true);
  assert.throws(() => engine.find("reset"), /found 0/);
});
