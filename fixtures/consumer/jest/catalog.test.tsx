import { setImmediate } from "node:timers/promises";
import { expect, jest, test } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native/pure.js";
import { withApp } from "./render-app.tsx";
import type { Transport } from "../app/session.tsx";

const email = () => screen.getByTestId("email-field");
const signIn = () => screen.getByRole("button", { name: "Sign in" });

async function submit(value: string) {
  await fireEvent.changeText(email(), value);
  await fireEvent(email(), "submitEditing", { nativeEvent: { text: value } });
}

test("submits the form and navigates to a catalog item and back", async () => {
  const request: Transport = async () =>
    Response.json({ token: "fixture-token" });

  await withApp("catalog", request, {}, async ({ back }) => {
    await submit("invalid");
    expect(screen.getByText("Enter a valid email")).toBeDefined();

    await submit("reader@example.com");
    await fireEvent.press(
      await screen.findByRole("button", { name: "First item" }),
    );
    expect(screen.queryByTestId("email-field")).toBeNull();
    expect(screen.getByText("Details for First item")).toBeDefined();
    expect(screen.queryByText("First item")).toBeNull();
    expect(await back()).toBe(true);
    expect(screen.getByText("First item")).toBeDefined();
  });
});

test("restores a session and receives initial and runtime links", async () => {
  const request = jest.fn<Transport>();
  const load = jest.fn(async (_key: string) =>
    JSON.stringify({ email: "saved@example.com", token: "saved-token" }),
  );
  const save = jest.fn(async () => {});

  await withApp(
    "catalog",
    request,
    {
      initialURL: "sim-catalog://item/one/Initial%20item",
      nativeModules: {
        SessionStorage: () => ({ getItem: load, setItem: save }),
      },
    },
    async ({ back, deliverURL }) => {
      expect(await screen.findByText("Details for Initial item")).toBeDefined();
      expect(screen.queryByTestId("email-field")).toBeNull();
      expect(load).toHaveBeenCalledWith("session");
      expect(save).not.toHaveBeenCalled();
      expect(request).not.toHaveBeenCalled();

      expect(await back()).toBe(true);
      await deliverURL("other-scheme://item/one/Ignored");
      expect(screen.getByText("First item")).toBeDefined();
      await deliverURL("sim-catalog://item/two/Runtime%20item");
      expect(screen.getByText("Details for Runtime item")).toBeDefined();
    },
  );
});

test("retries a failed request and persists the successful response", async () => {
  const transport = jest
    .fn<Transport>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ token: "retry-token" }));
  const save = jest.fn(async (_key: string, _value: string) => {});

  await withApp(
    "catalog",
    transport,
    {
      nativeModules: {
        SessionStorage: () => ({ getItem: async () => null, setItem: save }),
      },
    },
    async () => {
      await fireEvent.changeText(email(), "reader@example.com");
      await fireEvent.press(signIn());
      expect(await screen.findByText("Sign in failed")).toBeDefined();
      expect(save).not.toHaveBeenCalled();
      await fireEvent.press(signIn());
      expect(await screen.findByText("First item")).toBeDefined();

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
    },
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

    await withApp(
      "catalog",
      transport,
      {
        nativeModules: {
          SessionStorage: () => ({ getItem: async () => null, setItem: save }),
        },
      },
      async (_controls, result) => {
        await submit("reader@example.com");
        expect(screen.getByText("Signing in")).toBeDefined();
        expect(transport.mock.calls[0][1].signal?.aborted).toBe(false);

        if (action === "close") await result.unmount();
        else
          await fireEvent.press(
            screen.getByRole("button", { name: "Cancel sign in" }),
          );
        expect(transport.mock.calls[0][1].signal?.aborted).toBe(true);
        expect(abort).toHaveBeenCalledTimes(1);
        resolveResponse(Response.json({ token: "late-token" }));

        if (action === "cancel") {
          expect(await screen.findByText("Sign in cancelled")).toBeDefined();
          expect(screen.queryByText("First item")).toBeNull();
        } else await setImmediate();

        expect(save).not.toHaveBeenCalled();
      },
    );
  },
);

test("shows a restore failure for invalid data without starting a request", async () => {
  const request = jest.fn<Transport>();

  await withApp(
    "catalog",
    request,
    {
      nativeModules: {
        SessionStorage: () => ({
          getItem: async () => '{"email":"saved@example.com"}',
        }),
      },
    },
    async () => {
      expect(
        await screen.findByText("Could not restore session"),
      ).toBeDefined();
      expect(screen.queryByText("First item")).toBeNull();
      expect(request).not.toHaveBeenCalled();
    },
  );
});
