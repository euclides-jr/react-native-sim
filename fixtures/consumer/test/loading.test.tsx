import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { test } from "node:test";

const exec = promisify(execFile);

function run(source: string, platform = "ios") {
  return exec(
    process.execPath,
    [
      "--import",
      "tsx",
      "--import",
      "react-native-sim-prototype/register",
      "--input-type=module",
      "-e",
      source,
    ],
    {
      cwd: new URL("../", import.meta.url),
      timeout: 10_000,
      env: { ...process.env, REACT_NATIVE_SIM_PLATFORM: platform },
    },
  );
}

test("C01: public ESM and CommonJS entry points load", async () => {
  const { stdout } = await run(
    'import { mount, createSimulator } from "react-native-sim-prototype/standalone"; import { MemoryEngine } from "react-native-sim-prototype/engine"; import { createRequire } from "node:module"; const api = createRequire(import.meta.url)("react-native-sim-prototype/standalone"); console.log(typeof mount, typeof createSimulator, typeof api.mount, typeof MemoryEngine)',
  );

  assert.equal(stdout.trim(), "function function function function");
});

test("C02: extensionless application imports select iOS before native and generic", async () => {
  const { stdout } = await run('import "./probes/platform-entry.ts"');

  assert.equal(stdout.trim(), "ios");
});

test("C06: configured assets produce descriptors in ESM and CommonJS", async () => {
  const { stdout } = await run(
    'import logo from "./probes/logo.png"; import { createRequire } from "node:module"; const other = createRequire(import.meta.url)("./probes/logo.png"); console.log(logo.uri === other.uri, logo.uri.endsWith("/probes/logo.png"))',
  );

  assert.equal(stdout.trim(), "true true");
});

test("C03: public FlatList export and platform resolution work on both profiles", async () => {
  for (const platform of ["ios", "android"]) {
    const { stdout } = await run(
      `
      import { Dimensions, FlatList, Platform } from "react-native";
      import { platform } from "./probes/platform";
      console.log(Platform.OS, platform, Dimensions.get("window").width, typeof FlatList);
    `,
      platform,
    );

    assert.equal(
      stdout.trim(),
      platform === "ios"
        ? "ios ios 390 function"
        : "android android 412 function",
    );
  }
});

test("platform fallbacks, explicit extensions, aliases, and package entries are consistent", async () => {
  const { stdout } = await run(`
    import { platform as fallback } from "./probes/fallback";
    import { platform as generic } from "./probes/generic";
    import { platform as explicit } from "./probes/platform.ts";
    import { apiHost } from "@app/api-host";
    import exported from "sim-entry-exports";
    import main from "sim-entry-main";
    console.log(JSON.stringify([fallback, generic, explicit, apiHost, exported, main]));
  `);

  assert.deepEqual(JSON.parse(stdout), [
    "native",
    "generic",
    "generic",
    "https://example.invalid/session",
    "native-entry",
    "native-entry",
  ]);
});

test("unsupported imports retain explicit errors and resolution diagnostics", async () => {
  await assert.rejects(
    run('import "react-native/Libraries/Utilities/Platform"'),
    /Unsupported React Native deep import/,
  );
  await assert.rejects(
    run('import "@app/missing"'),
    /platform=ios.*@app\/missing.*react-native-sim.config.cjs/s,
  );
  await assert.rejects(
    run('import "sim-entry-exports/private"'),
    /ERR_PACKAGE_PATH_NOT_EXPORTED/,
  );
});
