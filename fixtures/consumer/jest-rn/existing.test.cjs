const { expect, test, jest: jestTools } = require("@jest/globals");
const { Platform, StyleSheet, View } = require("react-native");

test("the existing RN preset and setup still work alongside the simulator project", () => {
  expect(globalThis.existingRNSetup).toBe(true);
  expect(Platform.OS).toBe("ios");
  expect(StyleSheet.flatten([{ padding: 1 }, { padding: 2 }])).toEqual({
    padding: 2,
  });
  expect(View).toBeDefined();
  // The RN preset's own test environment remains intact, including fake timers.
  jestTools.useFakeTimers();
  const callback = jestTools.fn();

  setTimeout(callback, 20);
  jestTools.advanceTimersByTime(20);
  expect(callback).toHaveBeenCalledTimes(1);
  jestTools.useRealTimers();
});
