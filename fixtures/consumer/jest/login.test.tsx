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
