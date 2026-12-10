import { setImmediate } from "node:timers/promises";
import { expect, jest, test } from "@jest/globals";
import { renderCatalog } from "./render-app.tsx";
import type { Transport } from "../app/session.tsx";

test("submits the form and navigates from the catalog to a detail and back", async () => {
  const app = await renderCatalog(async () => ({
    ok: true,
    json: async () => ({ token: "fixture-token" }),
  }));
  const email = { testID: "email-field" };

  await app.focus(email);
  await app.type(email, "invalid");
  await app.submit(email);
  app.expectPresent({ text: "Enter a valid email" });

  await app.clear(email);
  await app.type(email, "reader@example.com");
  await app.submit(email);
  await app.findBy({ text: "First item" });
  app.expectAbsent(email);

  await app.press({ role: "button", name: "First item" });
  app.expectPresent({ text: "Details for First item" });
  app.expectAbsent({ text: "First item" });
  await app.back();
  app.expectPresent({ text: "First item" });
  app.expectAbsent({ text: "Details for First item" });
});

test("restores a saved session, opens the initial link, and receives a runtime link", async () => {
  const request = jest.fn<Transport>();
  const load = jest.fn(async (_key: string) =>
    JSON.stringify({ email: "saved@example.com", token: "saved-token" }),
  );
  const save = jest.fn(async () => {});
  const app = await renderCatalog(request, {
    initialURL: "sim-catalog://item/one/Initial%20item",
    nativeModules: {
      SessionStorage: () => ({ getItem: load, setItem: save }),
    },
  });

  await app.findBy({ text: "Details for Initial item" });
  app.expectAbsent({ testID: "email-field" });
  expect(load).toHaveBeenCalledWith("session");
  expect(save).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();

  await app.back();
  app.expectPresent({ text: "First item" });
  await app.deliverURL("other-scheme://item/one/Ignored");
  app.expectPresent({ text: "First item" });
  await app.deliverURL("sim-catalog://item/two/Runtime%20item");
  app.expectPresent({ text: "Details for Runtime item" });
});

test("retries a failed request and persists the successful response", async () => {
  const transport = jest
    .fn<Transport>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ token: "retry-token" }));
  const save = jest.fn(async (_key: string, _value: string) => {});
  const app = await renderCatalog(transport, {
    nativeModules: {
      SessionStorage: () => ({ getItem: async () => null, setItem: save }),
    },
  });
  const signIn = { role: "button", name: "Sign in" };

  await app.type({ testID: "email-field" }, "reader@example.com");
  await app.press(signIn);
  await app.findBy({ text: "Sign in failed" });
  expect(save).not.toHaveBeenCalled();
  await app.press(signIn);
  await app.findBy({ text: "First item" });

  expect(transport).toHaveBeenCalledTimes(2);
  expect(transport.mock.calls[0][1].body).toBe(
    '{"email":"reader@example.com"}',
  );
  expect(transport.mock.calls[1][1].signal).not.toBe(
    transport.mock.calls[0][1].signal,
  );
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith(
    "session",
    '{"email":"reader@example.com","token":"retry-token"}',
  );
});

test.each(["cancel", "close"] as const)(
  "aborts a pending request on %s and ignores a late response",
  async (action) => {
    let resolveResponse!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveResponse = resolve;
    });
    const abort = jest.fn();
    const transport = jest.fn<Transport>((_url, { signal }) => {
      signal?.addEventListener("abort", abort, { once: true });

      return pending;
    });
    const save = jest.fn(async () => {});
    const app = await renderCatalog(transport, {
      nativeModules: {
        SessionStorage: () => ({ getItem: async () => null, setItem: save }),
      },
    });

    await app.type({ testID: "email-field" }, "reader@example.com");
    await app.submit({ testID: "email-field" });
    app.expectPresent({ text: "Signing in" });
    const signal = transport.mock.calls[0][1].signal!;

    expect(signal.aborted).toBe(false);
    if (action === "close") await app.close();
    else await app.press({ role: "button", name: "Cancel sign in" });
    expect(signal.aborted).toBe(true);
    expect(abort).toHaveBeenCalledTimes(1);
    resolveResponse(Response.json({ token: "late-token" }));

    if (action === "cancel") {
      await app.waitFor(() => app.expectPresent({ text: "Sign in cancelled" }));
      app.expectAbsent({ text: "First item" });
    } else {
      await setImmediate();
      await expect(app.deliverURL("sim-catalog://catalog")).rejects.toThrow(
        "App is closed",
      );
    }

    expect(save).not.toHaveBeenCalled();
  },
);

test("shows a restore failure for invalid saved data without starting a request", async () => {
  const request = jest.fn<Transport>();
  const app = await renderCatalog(request, {
    nativeModules: {
      SessionStorage: () => ({
        getItem: async () => '{"email":"saved@example.com"}',
      }),
    },
  });

  await app.findBy({ text: "Could not restore session" });
  app.expectAbsent({ text: "First item" });
  expect(request).not.toHaveBeenCalled();
});
