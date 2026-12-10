import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as hostDelay } from "node:timers/promises";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { mount } from "../src/standalone.ts";

test("queries visible scoped text and accessibility metadata without sharing snapshot state", async () => {
  const app = await mount(
    <View>
      <View testID="section">
        <Pressable
          accessibilityRole="button"
          aria-label="Save changes"
          accessibilityState={{ selected: false }}
          aria-selected={true}
        >
          <Text>
            Save <Text>draft</Text>
          </Text>
        </Pressable>
        <Text>Duplicate</Text>
      </View>
      <Text>Duplicate</Text>
      <View accessibilityElementsHidden>
        <Text>Duplicate</Text>
      </View>
      <Text>
        Visible
        <View aria-hidden>
          <Text>Secret</Text>
        </View>
      </Text>
    </View>,
  );

  try {
    assert.equal(app.getBy({ text: "Save draft" }).type, "Text");
    assert.equal(app.getBy({ text: "Visible" }).type, "Text");
    assert.equal(app.queryBy({ text: "Secret" }), undefined);
    assert.equal(app.queryAll({ text: "Duplicate" }).length, 2);
    assert.throws(
      () => app.queryBy({ text: "Duplicate" }),
      /found 2[\s\S]*Candidates[\s\S]*tree excerpt/,
    );
    app.expectPresent({ text: "Duplicate", within: { testID: "section" } });

    const button = { role: "button", name: "Save", exact: false };
    const result = app.expectState(button, { selected: true });

    result.state!.selected = false;
    result.children.length = 0;
    assert.equal(
      app.expectState(button, { selected: true }).children.length,
      1,
    );
  } finally {
    await app.close();
  }
});

test("observation flushes late promises and propagates rejected application work", async () => {
  let complete!: () => void;
  let reject!: (error: Error) => void;
  const completion = new Promise<void>((resolve) => {
    complete = resolve;
  });
  const failure = new Promise<void>((_, rejectPromise) => {
    reject = rejectPromise;
  });

  function Example() {
    const [done, setDone] = useState(false);

    return (
      <View>
        <Pressable
          testID="start"
          onPress={async () => {
            await completion;
            setDone(true);
          }}
        />
        <Pressable testID="fail" onPress={() => failure} />
        {done && <Text>Ready</Text>}
      </View>
    );
  }

  const app = await mount(<Example />);

  try {
    await app.press({ testID: "start" });
    app.expectAbsent({ text: "Ready" });
    void hostDelay(5).then(complete);
    await app.waitFor(() =>
      assert.equal(app.queryBy({ text: "Ready" })?.type, "Text"),
    );
    await app.press({ testID: "fail" });
    const error = new Error("transport rejected");

    void hostDelay(5).then(() => reject(error));
    await assert.rejects(
      app.findBy({ text: "Missing" }),
      (actual) => actual === error,
    );
    await assert.rejects(
      app.waitFor(async () => {}),
      /synchronous check/,
    );
  } finally {
    await app.close();
  }
});

test("wait timeouts expose query diagnostics and leave virtual time alone by default", async () => {
  function Example() {
    const [done, setDone] = useState(false);

    return (
      <View>
        <Pressable
          testID="start"
          onPress={() => {
            setTimeout(() => setDone(true), 25);
          }}
        />
        <Text>{done ? "Done" : "Waiting"}</Text>
      </View>
    );
  }

  const app = await mount(<Example />);

  try {
    await app.press({ testID: "start" });
    await assert.rejects(
      app.findBy({ text: "Done" }, { timeout: 10 }),
      /timed out[\s\S]*tree excerpt[\s\S]*Waiting/,
    );
    assert.equal(app.now(), 0);
    assert.equal(app.pendingTimers(), 1);
    await app.findBy(
      { text: "Done" },
      { advanceTimers: true, interval: 10, timeout: 25 },
    );
    assert.equal(app.now(), 25);
    assert.equal(app.pendingTimers(), 0);
    app.expectAbsent({ text: "Waiting" });
  } finally {
    await app.close();
  }
});

test("a zero-timeout virtual wait processes only timers due now", async () => {
  function Example() {
    const [status, setStatus] = useState("Waiting");

    return (
      <Pressable
        testID="start"
        onPress={() => {
          setTimeout(() => setStatus("Ready"), 0);
          setTimeout(() => setStatus("Later"), 1);
        }}
      >
        <Text>{status}</Text>
      </Pressable>
    );
  }

  const app = await mount(<Example />);

  try {
    await app.press({ testID: "start" });
    await app.findBy({ text: "Ready" }, { advanceTimers: true, timeout: 0 });
    await assert.rejects(
      app.findBy({ text: "Later" }, { advanceTimers: true, timeout: 0 }),
      /timed out/,
    );
    assert.equal(app.now(), 0);
    assert.equal(app.pendingTimers(), 1);
  } finally {
    await app.close();
  }
});
