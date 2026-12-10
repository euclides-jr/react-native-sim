import React from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Dimensions,
  Animated,
  Linking,
} from "react-native";
import { View as AdapterView } from "../src/compat/react-native.tsx";
import { mount } from "../src/runtime.tsx";

const expectedOS = process.env.REACT_NATIVE_SIM_PLATFORM ?? "ios";

test("react-native package imports resolve to the simulator hosts", async () => {
  assert.equal(View, AdapterView);
  assert.equal(Platform.OS, expectedOS);
  assert.equal(Platform.Version, expectedOS === "android" ? 35 : 18);
  assert.equal(Platform.select({ ios: "ios", android: "android" }), expectedOS);
  assert.equal(
    Platform.select({ native: "native", default: "other" }),
    "native",
  );
  assert.deepEqual(Dimensions.get("window"), {
    width: expectedOS === "android" ? 412 : 390,
    height: expectedOS === "android" ? 915 : 844,
    scale: 1,
    fontScale: 1,
  });
  const app = await mount(
    <View>
      <Text>Imported from react-native</Text>
      <TextInput accessibilityLabel="Input" onChangeText={() => {}} />
      <Pressable accessibilityLabel="Button" onPress={() => {}} />
    </View>,
  );

  try {
    assert.equal(app.visible("Imported from react-native").type, "Text");
    await app.type("Input", "value");
    await app.press("Button");
  } finally {
    await app.close();
  }
});

test("hidden styles and accessibility hide entire imported host subtrees", async () => {
  const styles = StyleSheet.create({
    hidden: { display: "none" as const },
    visible: { display: "flex" as const },
  });
  const app = await mount(
    <>
      <View style={[styles.visible, [styles.hidden]]}>
        <Text>Style hidden</Text>
      </View>
      <View aria-hidden>
        <Text>Accessibility hidden</Text>
      </View>
      <View style={[styles.hidden, styles.visible]}>
        <Text>Visible override</Text>
      </View>
    </>,
  );

  try {
    assert.throws(() => app.visible("Style hidden"), /found 0/);
    assert.throws(() => app.visible("Accessibility hidden"), /found 0/);
    app.visible("Visible override");
  } finally {
    await app.close();
  }
});

test("unsupported native operations fail explicitly", () => {
  assert.throws(
    () =>
      Animated.timing(new Animated.Value(0), {
        toValue: 1,
        useNativeDriver: true,
      }),
    /not supported/,
  );
  assert.throws(() => Linking.openURL("https://example.com"), /not supported/);
});

test("the resolver supports CommonJS and rejects deep and unsupported named imports", async () => {
  const run = promisify(execFile);
  const args = ["--import", "tsx", "--import", "./src/register.mjs"];
  const cwd = new URL("../", import.meta.url);
  const result = await run(
    process.execPath,
    [...args, "-e", 'console.log(require("react-native").Platform.OS)'],
    { cwd },
  );

  assert.equal(result.stdout.trim(), expectedOS);
  await assert.rejects(
    run(
      process.execPath,
      [
        ...args,
        "--input-type=module",
        "-e",
        'import "react-native/Libraries/Utilities/Platform"',
      ],
      { cwd },
    ),
    /Unsupported React Native deep import/,
  );
  await assert.rejects(
    run(
      process.execPath,
      [
        ...args,
        "--input-type=module",
        "-e",
        'import { UnsupportedNativeComponent } from "react-native"',
      ],
      { cwd },
    ),
    /does not provide an export named 'UnsupportedNativeComponent'/,
  );
});
