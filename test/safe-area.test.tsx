import React, { act } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Dimensions, Text, StyleSheet } from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
  useSafeAreaFrame,
  type Metrics,
} from "react-native-safe-area-context";
import { createRoot } from "test-renderer";
import { mount } from "../src/runtime.tsx";

const metrics: Metrics = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 24, right: 3, bottom: 16, left: 3 },
};

function Probe({ name = "value" }: { name?: string }) {
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();

  return (
    <Text>{`${name}:${insets.top}/${insets.bottom}:${frame.width}x${frame.height}`}</Text>
  );
}

test("safe-area hooks require a provider and failed mounts clean up", async () => {
  await assert.rejects(mount(<Probe />), /No safe area value/);
  const app = await mount(
    <SafeAreaProvider>
      <Probe />
    </SafeAreaProvider>,
  );

  try {
    const { width, height } = Dimensions.get("window");

    app.visible(`value:0/0:${width}x${height}`);
  } finally {
    await app.close();
  }
});

test("safe-area events update context, copy metrics, and reject invalid input without changing state", async () => {
  const initial = structuredClone(metrics);
  const app = await mount(
    <SafeAreaProvider initialMetrics={initial}>
      <Probe />
    </SafeAreaProvider>,
  );

  try {
    initial.insets.top = 99;
    app.visible("value:24/16:400x800");
    const updated = {
      frame: { x: 0, y: 0, width: 800, height: 400 },
      insets: { top: 0, right: 20, bottom: 10, left: 20 },
    };

    await app.setSafeArea(updated);
    updated.insets.top = 99;
    app.visible("value:0/10:800x400");
    await assert.rejects(
      app.setSafeArea({ ...updated, insets: { ...updated.insets, top: NaN } }),
      /Invalid safe-area metric: top/,
    );
    app.visible("value:0/10:800x400");
  } finally {
    await app.close();
  }
});

test("nested providers inherit initial metrics and targeted events update only that provider", async () => {
  const app = await mount(
    <SafeAreaProvider accessibilityLabel="outer" initialMetrics={metrics}>
      <Probe name="outer" />
      <SafeAreaProvider accessibilityLabel="inner">
        <Probe name="inner" />
      </SafeAreaProvider>
    </SafeAreaProvider>,
  );

  try {
    app.visible("outer:24/16:400x800");
    app.visible("inner:24/16:400x800");
    await assert.rejects(app.setSafeArea(metrics), /found 2/);
    await app.setSafeArea(
      { ...metrics, insets: { ...metrics.insets, top: 5 } },
      "inner",
    );
    app.visible("inner:5/16:400x800");
    app.visible("outer:24/16:400x800");
  } finally {
    await app.close();
  }
});

test("SafeAreaView applies selected edge modes to padding or margin and updates styles", async () => {
  const renderer = createRoot({ textComponentTypes: ["Text"] });

  try {
    await act(async () =>
      renderer.render(
        <SafeAreaProvider initialMetrics={metrics}>
          <SafeAreaView
            accessibilityLabel="Padding"
            edges={{
              top: "maximum",
              right: "additive",
              bottom: "off",
              left: "off",
            }}
            style={[{ padding: 2, paddingVertical: 4 }, { paddingTop: 10 }]}
          />
          <SafeAreaView
            accessibilityLabel="Margin"
            mode="margin"
            edges={["bottom"]}
            style={{ margin: 1 }}
          />
        </SafeAreaProvider>,
      ),
    );
    const styleFor = (label: string) =>
      StyleSheet.flatten(
        renderer.container.queryAll(
          (node) => node.props.accessibilityLabel === label,
        )[0].props.style,
      );

    assert.equal(styleFor("Padding").paddingTop, 24);
    assert.equal(styleFor("Padding").paddingRight, 5);
    assert.equal(styleFor("Padding").paddingBottom, 4);
    assert.equal(styleFor("Padding").paddingLeft, 2);
    assert.equal(styleFor("Margin").marginBottom, 17);
    assert.equal(styleFor("Margin").marginTop, 1);
    const provider = renderer.container.queryAll(
      (node) => node.type === "SafeAreaProvider",
    )[0];

    await act(async () =>
      provider.props.onInsetsChange({
        nativeEvent: {
          ...metrics,
          insets: { ...metrics.insets, top: 6, bottom: 2 },
        },
      }),
    );
    assert.equal(styleFor("Padding").paddingTop, 10);
    assert.equal(styleFor("Margin").marginBottom, 3);
  } finally {
    await act(async () => renderer.unmount());
  }
});

test("safe-area updates reject missing providers and unsupported spacing", async () => {
  const app = await mount(<></>);

  try {
    await assert.rejects(app.setSafeArea(metrics), /found 0/);
  } finally {
    await app.close();
  }

  await assert.rejects(
    mount(
      <SafeAreaProvider>
        <SafeAreaView style={{ padding: "10%" }} />
      </SafeAreaProvider>,
    ),
    /numeric spacing/,
  );
});
