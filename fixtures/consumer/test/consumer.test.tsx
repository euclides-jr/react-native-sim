import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createSimulator } from "react-native-sim-prototype/src/runtime.tsx";
import { MemoryEngine } from "react-native-sim-prototype/src/engine.ts";
import type { View } from "react-native-sim-prototype/src/engine.ts";

async function setup(ok = true) {
  const saved = new Map<string, string>();
  const requests: { url: string; method: string; body: string }[] = [];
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

  const simulator = createSimulator({
    engine: new RecordingEngine(),
    nativeModules: {
      SessionStorage: () => ({
        async setItem(key: string, value: string) {
          saved.set(key, value);
        },
      }),
    },
  });

  try {
    const { LoginApp } = await simulator.run(() => import("../app/login.tsx"));
    const { createServices } = await simulator.run(
      () => import("../app/session.tsx"),
    );
    const services = createServices(
      (url, options) =>
        new Promise((resolve) => {
          requests.push({ url, ...options });
          setTimeout(
            () => resolve({ ok, json: async () => ({ token: "test-token" }) }),
            25,
          );
        }),
    );
    const app = await simulator.mount(<LoginApp services={services} />);

    return { simulator, app, services, saved, requests, hostTypes };
  } catch (error) {
    await simulator.close();
    throw error;
  }
}

test("the consumer uses an installed copy and shares its React with the runtime", () => {
  const runtime = import.meta
    .resolve("react-native-sim-prototype/src/runtime.tsx");
  const requireRuntime = createRequire(runtime);
  const requireConsumer = createRequire(import.meta.url);
  const path = fileURLToPath(runtime);

  assert.equal(
    realpathSync(path),
    path,
    "the runtime must not be a source symlink",
  );
  assert.ok(
    path.includes(
      "/fixtures/consumer/node_modules/react-native-sim-prototype/",
    ),
  );
  assert.equal(
    requireRuntime.resolve("react"),
    requireConsumer.resolve("react"),
  );
  assert.equal(
    requireRuntime.resolve("@react-navigation/native"),
    requireConsumer.resolve("@react-navigation/native"),
  );
  for (const dependency of [
    "babel-jest",
    "jest-environment-node",
    "@babel/plugin-transform-dynamic-import",
  ]) {
    assert.ok(
      requireRuntime
        .resolve(dependency)
        .includes("/fixtures/consumer/node_modules/"),
      `${dependency} must be installed in the consumer rather than borrowed from the checkout`,
    );
  }
});

test("inventory C05: a labeled button with matching child text is ambiguous", async () => {
  const { simulator, app, requests, hostTypes } = await setup();

  try {
    assert.ok(hostTypes.has("ScreenStack"));
    assert.ok(hostTypes.has("Screen"));
    app.visible("Signed out");
    await app.type("Email", "reader@example.com");
    await assert.rejects(app.press("Sign in"), /found 2/);
    assert.equal(
      requests.length,
      0,
      "ambiguous dispatch must not call the API",
    );
  } finally {
    await simulator.close();
  }

  await assert.rejects(app.press("Sign in"), /App is closed/);
});

test("consumer API and store persist through the native boundary and update subscribers", async () => {
  const { simulator, app, services, saved, requests } = await setup();

  try {
    // Exercise services directly: C05 prevents claiming UI submission coverage.
    const completion = simulator.run(async () => {
      await services.store.save(await services.api.login("reader@example.com"));
    });

    assert.equal(services.store.getSnapshot(), null);
    assert.equal(saved.size, 0);
    await app.advanceTime(24);
    app.visible("No session");
    await app.advanceTime(1);
    await completion;
    app.visible("Welcome reader@example.com");
    assert.deepEqual(requests, [
      {
        url: "https://example.invalid/session",
        method: "POST",
        body: JSON.stringify({ email: "reader@example.com" }),
      },
    ]);
    assert.deepEqual(
      JSON.parse(saved.get("session")!),
      services.store.getSnapshot(),
    );
  } finally {
    await simulator.close();
  }
});

test("service failure leaves storage and session empty in a fresh simulation", async () => {
  const { simulator, app, services, saved } = await setup(false);

  try {
    const completion = simulator.run(async () => {
      await services.store.save(await services.api.login("reader@example.com"));
    });
    const rejected = assert.rejects(completion, /Sign in failed/);

    await app.advanceTime(25);
    await rejected;
    app.visible("No session");
    assert.equal(services.store.getSnapshot(), null);
    assert.equal(saved.size, 0);
  } finally {
    await simulator.close();
  }
});

test("closing during a request discards pending transport work", async () => {
  const { simulator, app, services, saved } = await setup();

  try {
    // This transport's timer is simulated; this does not prove HTTP cancellation.
    void simulator.run(async () => {
      await services.store.save(await services.api.login("reader@example.com"));
    });
    assert.ok(app.pendingTimers() > 0);
  } finally {
    await simulator.close();
  }

  const next = await setup();

  try {
    await next.app.advanceTime(25);
    assert.equal(saved.size, 0);
    assert.equal(services.store.getSnapshot(), null);
    next.app.visible("No session");
  } finally {
    await next.simulator.close();
  }

  await assert.rejects(app.advanceTime(25), /App is closed/);
});

test("inventory C03: full application import is blocked by FlatList", async () => {
  const simulator = createSimulator();

  try {
    await assert.rejects(
      simulator.run(() => import("../app/app.tsx")),
      /does not provide an export named 'FlatList'/,
    );
  } finally {
    await simulator.close();
  }
});

test("inventory C04: an input testID cannot be used as a label query", async () => {
  const { simulator, app } = await setup();

  try {
    app.visible("Email");
    assert.throws(() => app.visible("email-field"), /found 0/);
  } finally {
    await simulator.close();
  }
});
