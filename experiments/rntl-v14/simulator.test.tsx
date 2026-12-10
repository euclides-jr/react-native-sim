import React from "react";
import { expect, test } from "@jest/globals";
import { Dimensions, FlatList, Platform, Pressable, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native/pure";
import { toBeVisible } from "@testing-library/react-native/matchers";
import { NavigationApp } from "../../examples/navigation-app.tsx";
import { withSimulation } from "../../src/index.ts";

expect.extend({ toBeVisible });

test("the simulator preset needs an active scope for navigation effects", async () => {
  await expect(render(<NavigationApp />)).rejects.toThrow(
    /Register back handlers inside a mounted app/,
  );
});

test("RNTL can navigate with simulator hosts when a scope supplies back and URL services", async () => {
  await withSimulation({}, async ({ back }) => {
    await render(<NavigationApp />);
    expect(Platform.OS).toBe(process.env.REACT_NATIVE_SIM_PLATFORM ?? "ios");
    const { width, height } = Dimensions.get("window");

    expect(
      screen.getByText(`Insets 0/0; frame ${width}x${height}`),
    ).toBeVisible();
    expect(screen.getByText("Start focused")).toBeVisible();
    await fireEvent.press(screen.getByLabelText("Start"));
    expect(screen.getByText("Form focused")).toBeVisible();
    expect(screen.queryByLabelText("Start")).toBeNull();
    expect(await back()).toBe(true);
    expect(screen.getByText("Start focused")).toBeVisible();
  });
});

test("the headless Pressable host needs explicit accessibility for RNTL role queries", async () => {
  let selected = false;

  await withSimulation({}, async () => {
    await render(
      <FlatList
        data={[{ id: "one" }]}
        renderItem={() => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              selected = true;
            }}
          >
            <Text>First item</Text>
          </Pressable>
        )}
      />,
    );

    expect(screen.queryByRole("button", { name: "First item" })).toBeNull();
    await fireEvent.press(screen.getByText("First item"));
    expect(selected).toBe(true);
  });
});
