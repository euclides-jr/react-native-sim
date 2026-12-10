import { expect, test } from "@jest/globals";
import { renderNavigation } from "./render-navigation.tsx";

test("previews a profile and retains the form when navigating back", async () => {
  const app = await renderNavigation();

  await app.type("Name", "Ada");
  await app.press("Preview profile");
  expect(app.visible("Profile for Ada")).toBeDefined();

  await app.press("Back to profile form");
  expect(app.visible("Edit profile")).toBeDefined();
  await app.press("Preview profile");
  expect(app.visible("Profile for Ada")).toBeDefined();
});

test("previous screen content is absent after navigation", async () => {
  const app = await renderNavigation();

  await app.type("Name", "Grace");
  await app.press("Preview profile");
  expect(() => app.visible("Edit profile")).toThrow();
  await app.press("Back to profile form");
  expect(() => app.visible("Profile for Grace")).toThrow();
});
