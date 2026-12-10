import { expect, jest, test } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native/pure.js";
import { withApp } from "./render-app.tsx";
import type { Transport } from "../app/session.tsx";

const signIn = () => screen.getByRole("button", { name: "Sign in" });
const email = () => screen.getByTestId("email-field");

test("renders signed out without submitting while editing", async () => {
  const transport = jest.fn<Transport>();

  await withApp("login", transport, {}, async () => {
    expect(screen.getByText("Signed out")).toBeDefined();
    await fireEvent.changeText(email(), "reader@example.com");
    expect(screen.getByText("No session")).toBeDefined();
    expect(transport).not.toHaveBeenCalled();
  });
});

test.each([true, false])(
  "observes loading and the result of signing in (ok: %s)",
  async (ok) => {
    const transport: Transport = () =>
      new Promise((resolve) => {
        setTimeout(
          () =>
            resolve({
              ok,
              json: async () => ({ token: "fixture-token" }),
            }),
          25,
        );
      });

    await withApp("login", transport, {}, async ({ advanceTime }) => {
      await fireEvent.changeText(email(), "reader@example.com");
      expect(screen.getByDisplayValue("reader@example.com")).toBeDefined();
      await fireEvent.press(signIn());
      expect(screen.getByText("Signing in")).toBeDefined();
      expect(
        screen.getByRole("button", { name: "Sign in", disabled: true }),
      ).toBeDefined();

      await advanceTime(25);
      expect(
        await screen.findByText(ok ? "Signed in" : "Sign in failed"),
      ).toBeDefined();
      expect(screen.queryByText("Signing in")).toBeNull();
      expect(
        screen.getByText(ok ? "Welcome reader@example.com" : "No session"),
      ).toBeDefined();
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

    await withApp("login", transport, {}, async () => {
      await fireEvent.changeText(email(), "reader@example.com");
      await fireEvent.press(signIn());
      expect(await screen.findByText(message)).toBeDefined();
      expect(
        screen.queryByRole("button", { name: "Cancel sign in" }),
      ).toBeNull();
      await fireEvent.press(signIn());
      expect(await screen.findByText("Signed in")).toBeDefined();
      expect(transport).toHaveBeenCalledTimes(2);
    });
  },
);
