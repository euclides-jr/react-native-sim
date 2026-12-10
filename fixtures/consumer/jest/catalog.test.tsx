import { test } from "@jest/globals";
import { renderCatalog } from "./render-app.tsx";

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
