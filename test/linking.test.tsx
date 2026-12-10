import assert from "node:assert/strict";
import { test } from "node:test";
import React, { useEffect, useState } from "react";
import { Linking, Text } from "react-native";
import { mount } from "../src/standalone.ts";

test("initial and runtime URLs belong to the receiving mount", async () => {
  function Screen() {
    const [label, setLabel] = useState("Waiting");

    useEffect(() => {
      void Linking.getInitialURL().then((url) => setLabel(url ?? "No link"));
      const subscription = Linking.addEventListener("url", async ({ url }) => {
        await Promise.resolve();
        setLabel(url);
      });

      return () => subscription.remove();
    }, []);

    return <Text>{label}</Text>;
  }

  const first = await mount(<Screen />, { initialURL: "example://initial" });
  const second = await mount(<Screen />);

  try {
    first.expectPresent({ text: "example://initial" });
    second.expectPresent({ text: "No link" });
    await first.deliverURL("example://update");
    first.expectPresent({ text: "example://update" });
    second.expectPresent({ text: "No link" });
    await assert.rejects(first.deliverURL("relative/path"), /absolute URL/);
    await first.close();
    await assert.rejects(first.deliverURL("example://closed"), /App is closed/);
    await second.deliverURL("example://second");
    second.expectPresent({ text: "example://second" });
  } finally {
    await first.close();
    await second.close();
  }
});

test("URL subscriptions can be removed and listener errors reach the caller", async () => {
  const calls: string[] = [];
  const failure = new Error("URL listener failed");

  function Screen() {
    useEffect(() => {
      const first = Linking.addEventListener("url", ({ url }) => {
        calls.push(url);
        removed.remove();
      });
      const removed = Linking.addEventListener("url", () =>
        calls.push("removed"),
      );
      const broken = Linking.addEventListener("url", async () => {
        throw failure;
      });

      return () => {
        first.remove();
        broken.remove();
      };
    }, []);

    return <Text>Listening</Text>;
  }

  const app = await mount(<Screen />);

  try {
    await assert.rejects(
      app.deliverURL("example://update"),
      (error) => error === failure,
    );
    assert.deepEqual(calls, ["example://update", "removed"]);
    await assert.rejects(
      app.deliverURL("example://next"),
      (error) => error === failure,
    );
    assert.deepEqual(calls, ["example://update", "removed", "example://next"]);
  } finally {
    await app.close();
  }
});

test("delivery commits earlier listener updates before reporting a synchronous error", async () => {
  const failure = new Error("URL listener failed");

  function Screen() {
    const [label, setLabel] = useState("Waiting");

    useEffect(() => {
      const first = Linking.addEventListener("url", ({ url }) => setLabel(url));
      const broken = Linking.addEventListener("url", () => {
        throw failure;
      });

      return () => {
        first.remove();
        broken.remove();
      };
    }, []);

    return <Text>{label}</Text>;
  }

  const app = await mount(<Screen />);

  try {
    await assert.rejects(
      app.deliverURL("example://update"),
      (error) => error === failure,
    );
    app.expectPresent({ text: "example://update" });
  } finally {
    await app.close();
  }
});
