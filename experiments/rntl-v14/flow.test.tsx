import React, { useState } from "react";
import { expect, test } from "@jest/globals";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import {
  fireEvent,
  render,
  screen,
  userEvent,
} from "@testing-library/react-native";
import { NavigationApp } from "../../examples/navigation-app.tsx";

test("navigates with parameters, tracks focus, hides inactive screens, and retains form state", async () => {
  const events: string[] = [];
  const result = await render(
    <NavigationApp
      onLifecycle={(event) => events.push(event)}
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, right: 0, bottom: 0, left: 0 },
      }}
    />,
  );
  const user = userEvent.setup();

  expect(screen.getByText("Start focused")).toBeVisible();
  expect(screen.getByText("Insets 0/0; frame 390x844")).toBeVisible();
  expect(result.container.children.length).toBeGreaterThan(0);
  expect(result.toJSON()).not.toBeNull();

  await user.press(screen.getByLabelText("Start"));
  expect(screen.getByText("Form focused")).toBeVisible();
  expect(screen.queryByLabelText("Start")).toBeNull();
  expect(
    screen.getByText("Start blurred", { includeHiddenElements: true }),
  ).not.toBeVisible();
  await user.type(screen.getByLabelText("Email"), "reader@example.com");
  expect(screen.getByDisplayValue("reader@example.com")).toBeVisible();

  await fireEvent.press(screen.getByLabelText("Continue"));
  expect(await screen.findByText("reader@example.com")).toBeVisible();
  expect(screen.queryByLabelText("Continue")).toBeNull();
  expect(events).toEqual(
    expect.arrayContaining([
      "Start:blur",
      "Start:cleanup",
      "Form:focus",
      "Form:blur",
      "Form:cleanup",
      "Done:focus",
    ]),
  );

  await user.press(screen.getByLabelText("Back"));
  expect(screen.getByText("Form focused")).toBeVisible();
  expect(screen.getByDisplayValue("reader@example.com")).toBeVisible();
  await result.unmount();
  expect(events.at(-1)).toBe("Form:cleanup");
});

test("presses a FlatList row and observes asynchronous state", async () => {
  function Catalog() {
    const [label, setLabel] = useState("Choose an item");

    return (
      <>
        <Text>{label}</Text>
        <FlatList
          data={[{ id: "one", title: "First item" }]}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                await Promise.resolve();
                setLabel(`Selected ${item.id}`);
              }}
            >
              <Text>{item.title}</Text>
            </Pressable>
          )}
        />
      </>
    );
  }

  await render(<Catalog />);
  expect(screen.getByText("Choose an item")).toBeVisible();
  await userEvent
    .setup()
    .press(screen.getByRole("button", { name: "First item" }));
  expect(await screen.findByText("Selected one")).toBeVisible();
});

test("dispatches keyboard submission and observes the submitted value", async () => {
  function Form() {
    const [value, setValue] = useState("");
    const [submitted, setSubmitted] = useState("");

    return (
      <>
        <TextInput
          accessibilityLabel="Query"
          value={value}
          onChangeText={setValue}
          onSubmitEditing={({ nativeEvent }) => setSubmitted(nativeEvent.text)}
        />
        <Text>{`Submitted: ${submitted}`}</Text>
      </>
    );
  }

  await render(<Form />);
  const input = screen.getByLabelText("Query");

  await userEvent.setup().type(input, "item");
  await fireEvent(input, "submitEditing", { nativeEvent: { text: "item" } });
  expect(screen.getByText("Submitted: item")).toBeVisible();
});

test("query visibility and explicit hidden-target dispatch are separate", async () => {
  let presses = 0;

  await render(
    <View style={{ display: "none" }}>
      <Pressable onPress={() => presses++}>
        <Text>Hidden action</Text>
      </Pressable>
    </View>,
  );

  expect(screen.queryByText("Hidden action")).toBeNull();
  const hidden = screen.getByText("Hidden action", {
    includeHiddenElements: true,
  });

  expect(hidden).not.toBeVisible();
  await fireEvent.press(hidden);
  expect(presses).toBe(1);
});
