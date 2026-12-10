import React from "react";
import { expect, jest, test } from "@jest/globals";
import { createSimulator } from "react-native-sim-prototype/jest/runtime";
import { MemoryEngine } from "react-native-sim-prototype/src/engine.ts";
import type { View } from "react-native-sim-prototype/src/engine.ts";

jest.mock("../../fixtures/consumer/app/api-host.ts", () => ({
  apiHost: "https://mock.example/session",
}));

async function setup(ok = true) {
  const saved = new Map<string, string>();
  const hosts = new Set<string>();
  const persist = jest.fn(async (key: string, value: string) => {
    saved.set(key, value);
  });

  class RecordingEngine extends MemoryEngine {
    commit(root: View) {
      function record(node: View) {
        hosts.add(node.type);
        node.children.forEach(record);
      }

      record(root);
      super.commit(root);
    }
  }

  const simulator = createSimulator({
    engine: new RecordingEngine(),
    nativeModules: { SessionStorage: () => ({ setItem: persist }) },
  });
  const { LoginApp } = await simulator.run(
    () => import("../../fixtures/consumer/app/login.tsx"),
  );
  const { createServices } = await simulator.run(
    () => import("../../fixtures/consumer/app/session.tsx"),
  );
  const transport = jest.fn(
    (_url: string, _options: { method: string; body: string }) =>
      new Promise<{ ok: boolean; json(): Promise<{ token: string }> }>(
        (resolve) => {
          setTimeout(
            () => resolve({ ok, json: async () => ({ token: "jest-token" }) }),
            25,
          );
        },
      ),
  );
  const services = createServices(transport);
  const app = await simulator.mount(<LoginApp services={services} />);

  return { simulator, app, services, persist, saved, hosts, transport };
}

test("queries controls in the actual native-stack JS view", async () => {
  const { app, hosts, transport } = await setup();

  expect(hosts.has("ScreenStack")).toBe(true);
  expect(hosts.has("Screen")).toBe(true);
  const email = { testID: "email-field" };
  const button = { role: "button", name: "Sign in" };

  await app.type(email, "reader@example.com");
  app.expectValue(email, "reader@example.com");
  await expect(app.press("Sign in")).rejects.toThrow(/found 2/);
  expect(transport).not.toHaveBeenCalled();
  await app.press(button);
  app.expectEnabled(button, false);
  await expect(app.press(button)).rejects.toThrow("Disabled view");
  expect(transport).toHaveBeenCalledTimes(1);
});

test("Jest service mocks coexist with real navigation and scoped native storage", async () => {
  const { simulator, app, services, persist, transport } = await setup();
  const completion = simulator.run(async () => {
    await services.store.save(await services.api.login("reader@example.com"));
  });

  await app.advanceTime(24);
  app.visible("No session");
  expect(persist).not.toHaveBeenCalled();
  await app.advanceTime(1);
  await completion;
  expect(transport).toHaveBeenCalledWith("https://mock.example/session", {
    method: "POST",
    body: JSON.stringify({ email: "reader@example.com" }),
  });
  expect(persist).toHaveBeenCalledTimes(1);
  expect(JSON.parse(persist.mock.calls[0][1])).toEqual({
    email: "reader@example.com",
    token: "jest-token",
  });
  app.visible("Welcome reader@example.com");
});

test("a failed service leaves a fresh store empty", async () => {
  const { simulator, app, services, persist } = await setup(false);
  const rejected = expect(
    simulator.run(() => services.api.login("reader@example.com")),
  ).rejects.toThrow("Sign in failed");

  await app.advanceTime(25);
  await rejected;
  app.visible("No session");
  expect(persist).not.toHaveBeenCalled();
});

test("closing a pending request prevents a later simulation from completing its storage write", async () => {
  const first = await setup();

  void first.simulator.run(async () => {
    await first.services.store.save(
      await first.services.api.login("reader@example.com"),
    );
  });
  await first.simulator.close();
  const next = await setup();

  await next.app.advanceTime(25);
  expect(first.persist).not.toHaveBeenCalled();
  expect(first.services.store.getSnapshot()).toBeNull();
  next.app.visible("No session");
  await expect(first.app.advanceTime(25)).rejects.toThrow("App is closed");
});
