import React, { useState } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mount, Text, TextInput, Pressable } from "../src/runtime.tsx";
import { Stack } from "../src/navigation.tsx";

function Start({ navigation }: any) {
  return (
    <Pressable
      accessibilityLabel="Start"
      onPress={() => navigation.navigate("Form")}
    />
  );
}

function Form({ navigation }: any) {
  const [email, setEmail] = useState("");

  return (
    <>
      <TextInput
        accessibilityLabel="Email"
        value={email}
        onChangeText={setEmail}
      />
      <Pressable
        accessibilityLabel="Continue"
        onPress={() => navigation.navigate("Done", { email })}
      />
    </>
  );
}

function Done({ route, navigation }: any) {
  return (
    <>
      <Text>{route.params.email}</Text>
      <Pressable
        accessibilityLabel="Back"
        onPress={() => navigation.goBack()}
      />
    </>
  );
}

test("multi-screen flow", async () => {
  const app = await mount(
    <Stack initialRoute="Start" screens={{ Start, Form, Done }} />,
  );

  try {
    await app.press("Start");
    await app.type("Email", "user@example.com");
    await app.press("Continue");
    assert.equal(app.visible("user@example.com").type, "Text");
    assert.throws(() => app.visible("Continue"));
    await app.press("Back");
    app.visible("Continue");
    assert.throws(() => app.visible("Back"));
    await app.press("Continue");
    assert.equal(app.visible("user@example.com").type, "Text");
  } finally {
    await app.close();
  }
});
