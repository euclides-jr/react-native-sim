import React, { useEffect } from "react";
import { expect, jest, test } from "@jest/globals";
import { Text } from "react-native";
import { mount } from "react-native-sim-prototype/jest/runtime";

const unmounted = jest.fn();
const fired = jest.fn();
let previous: Awaited<ReturnType<typeof mount>>;

function Owned() {
  useEffect(() => {
    setTimeout(fired, 50);

    return () => {
      unmounted();
    };
  }, []);

  return <Text>owned</Text>;
}

test("registers a mount and timer for automatic cleanup", async () => {
  previous = await mount(<Owned />);
  previous.visible("owned");
});

test("the next test cannot invoke or advance the preceding mount", async () => {
  expect(unmounted).toHaveBeenCalledTimes(1);
  await expect(previous.advanceTime(50)).rejects.toThrow("App is closed");
  const next = await mount(<Text>fresh</Text>);

  await next.advanceTime(50);
  expect(fired).not.toHaveBeenCalled();
});

test.failing("a failing assertion still releases its mount", async () => {
  previous = await mount(<Owned />);
  throw new Error("Intentional failure to exercise Jest teardown");
});

test("cleanup runs after the expected failure", async () => {
  expect(unmounted).toHaveBeenCalledTimes(2);
  await expect(previous.advanceTime(50)).rejects.toThrow("App is closed");
  expect(fired).not.toHaveBeenCalled();
});
