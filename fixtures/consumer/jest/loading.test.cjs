const { expect, test } = require("@jest/globals");

test("the public Jest loader resolves profile-specific files, aliases, and configured assets", () => {
  const expected = process.env.REACT_NATIVE_SIM_PLATFORM ?? "ios";
  const { Platform } = require("react-native");

  expect(Platform.OS).toBe(expected);
  expect(require("../probes/platform").platform).toBe(expected);
  expect(require("../probes/fallback").platform).toBe("native");
  expect(require("../probes/generic").platform).toBe("generic");
  expect(require("../probes/platform.ts").platform).toBe("generic");
  expect(require("@app/api-host").apiHost).toBe(
    "https://example.invalid/session",
  );
  expect(require("../probes/logo.png").uri).toMatch(/\/probes\/logo.png$/);
  expect(require("sim-entry-exports")).toBe("native-entry");
  expect(require("sim-entry-main")).toBe("native-entry");
  expect(() => require("react-native/Libraries/Utilities/Platform")).toThrow();
  expect(() => require("sim-entry-exports/private")).toThrow();
});
