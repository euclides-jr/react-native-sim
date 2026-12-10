import React from "react";
import { Dimensions } from "react-native";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mount } from "../src/runtime.tsx";
import { NavigationApp } from "../examples/navigation-app.tsx";
import { MemoryEngine, type View } from "../src/engine.ts";

test("multi-screen flow", async () => {
  const app = await mount(<NavigationApp />);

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

test("native JS screen adapter preserves navigation focus, cleanup, and hardware back", async () => {
  const events: string[] = [];
  const hostTypes = new Set<string>();

  class RecordingEngine extends MemoryEngine {
    commit(root: View) {
      function record(node: View) {
        hostTypes.add(node.type);
        node.children.forEach(record);
      }

      record(root);
      super.commit(root);
    }
  }

  const app = await mount(
    <NavigationApp onLifecycle={(event) => events.push(event)} />,
    new RecordingEngine(),
  );

  try {
    assert.ok(
      hostTypes.has("ScreenStack"),
      "the native JS navigator must load the screens adapter",
    );
    assert.ok(hostTypes.has("Screen"));
    assert.deepEqual(
      events.filter((event) => event.endsWith(":focus")),
      ["Start:focus"],
    );
    app.visible("Start focused");
    assert.equal(await app.back(), false);
    await app.press("Start");
    assert.deepEqual(
      events.filter((event) => /:(focus|blur)$/.test(event)),
      ["Start:focus", "Start:blur", "Form:focus"],
    );
    assert.equal(events.filter((event) => event === "Start:cleanup").length, 1);
    app.visible("Form focused");
    await assert.rejects(app.press("Start"), /found 0/);
    await app.type("Email", "native@example.com");
    await app.press("Continue");
    app.visible("Done focused");
    assert.equal(events.filter((event) => event === "Form:cleanup").length, 1);
    assert.equal(await app.back(), true);
    app.visible("Form focused");
    assert.throws(() => app.visible("Done focused"), /found 0/);
    assert.equal(events.filter((event) => event === "Done:cleanup").length, 1);
    await app.press("Continue");
    app.visible("native@example.com");
    assert.equal(await app.back(), true);
    assert.equal(await app.back(), true);
    app.visible("Start focused");
    assert.equal(await app.back(), false);
  } finally {
    await app.close();
  }

  for (const name of ["Start", "Form", "Done"]) {
    assert.equal(
      events.filter((event) => event === `${name}:effect`).length,
      events.filter((event) => event === `${name}:cleanup`).length,
      `${name} focus effects must all clean up`,
    );
  }
});

test("back events and safe-area updates are isolated between live application mounts", async () => {
  const firstEvents: string[] = [];
  const first = await mount(
    <NavigationApp onLifecycle={(event) => firstEvents.push(event)} />,
  );
  const second = await mount(<NavigationApp />);

  try {
    await first.press("Start");
    await second.press("Start");
    await first.setSafeArea({
      frame: { x: 0, y: 0, width: 800, height: 600 },
      insets: { top: 20, right: 0, bottom: 10, left: 0 },
    });
    first.visible("Insets 20/10; frame 800x600");
    const { width, height } = Dimensions.get("window");

    second.visible(`Insets 0/0; frame ${width}x${height}`);
    assert.equal(await first.back(), true);
    first.visible("Start focused");
    second.visible("Form focused");
    await first.close();
    const eventCount = firstEvents.length;

    assert.equal(await second.back(), true);
    second.visible("Start focused");
    assert.equal(firstEvents.length, eventCount);
    await assert.rejects(first.back(), /App is closed/);
  } finally {
    await first.close();
    await second.close();
  }
});
