import { expect, jest, test } from "@jest/globals";
import { renderLogin } from "./render-app.tsx";
import type { Transport } from "../app/session.tsx";

test("renders the signed-out application with its normal providers", async () => {
  const app = await renderLogin();

  expect(app.visible("Signed out")).toBeDefined();
  expect(app.visible("No session")).toBeDefined();
});

test("editing the form does not submit a request", async () => {
  const transport = jest.fn<Transport>();
  const app = await renderLogin({ transport });

  await app.type("Email", "reader@example.com");
  expect(transport).not.toHaveBeenCalled();
  expect(app.visible("No session")).toBeDefined();
});

test.each([true, false])(
  "observes loading and the result of signing in (ok: %s)",
  async (ok) => {
    const transport: Transport = () =>
      new Promise((resolve) => {
        setTimeout(
          () => resolve({ ok, json: async () => ({ token: "fixture-token" }) }),
          25,
        );
      });
    const app = await renderLogin({ transport });
    const email = { testID: "email-field" };
    const signIn = { role: "button", name: "Sign in" };

    await app.type(email, "reader@example.com");
    app.expectValue(email, "reader@example.com");
    await app.press(signIn);
    app.expectPresent({ text: "Signing in" });
    app.expectEnabled(signIn, false);

    await app.findBy(
      { text: ok ? "Signed in" : "Sign in failed" },
      { advanceTimers: true },
    );
    app.expectAbsent({ text: "Signing in" });
    app.expectEnabled(signIn);
    app.expectPresent({
      text: ok ? "Welcome reader@example.com" : "No session",
    });
  },
);

test.each(["Signing in", "Saving session"])(
  "can retry after an error message of %s",
  async (message) => {
    const transport = jest
      .fn<Transport>()
      .mockRejectedValueOnce(new Error(message))
      .mockResolvedValueOnce(Response.json({ token: "retry-token" }));
    const app = await renderLogin({ transport });
    const signIn = { role: "button", name: "Sign in" };

    await app.type({ testID: "email-field" }, "reader@example.com");
    await app.press(signIn);
    app.expectPresent({ text: message });
    app.expectAbsent({ role: "button", name: "Cancel sign in" });
    app.expectEnabled(signIn);
    await app.press(signIn);
    await app.findBy({ text: "Signed in" });
    expect(transport).toHaveBeenCalledTimes(2);
  },
);
