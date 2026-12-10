import React from "react";
import { expect, test } from "@jest/globals";
import {
  render,
  screen,
  userEvent,
} from "@testing-library/react-native/pure.js";
import { withSimulation } from "react-native-sim-prototype";
import { NavigationApp } from "../app/navigation.tsx";
import { SafeAreaFixture } from "./safe-area.tsx";

test("previews a profile and retains the form when scoped hardware back returns", async () => {
  await withSimulation({}, async ({ advanceTime, back }) => {
    await render(<NavigationApp />, { wrapper: SafeAreaFixture });
    const user = userEvent.setup({ advanceTimers: advanceTime });

    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.press(screen.getByLabelText("Preview profile"));
    expect(screen.getByText("Profile for Ada")).toBeDefined();
    expect(screen.queryByText("Edit profile")).toBeNull();

    expect(await back()).toBe(true);
    expect(screen.getByText("Edit profile")).toBeDefined();
    expect(screen.getByDisplayValue("Ada")).toBeDefined();
    expect(screen.queryByText("Profile for Ada")).toBeNull();
    expect(await back()).toBe(false);
  });
});
