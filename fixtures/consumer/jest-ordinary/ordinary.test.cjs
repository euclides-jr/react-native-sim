const { test, expect, jest: jestTools } = require("@jest/globals");

test("ordinary Jest tests keep their own fake timers", () => {
  jestTools.useFakeTimers();
  const callback = jestTools.fn();

  setTimeout(callback, 10);
  jestTools.advanceTimersByTime(10);
  expect(callback).toHaveBeenCalledTimes(1);
  jestTools.useRealTimers();
});
