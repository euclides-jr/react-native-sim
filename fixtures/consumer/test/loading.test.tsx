import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { test } from "node:test";

const exec = promisify(execFile);

function run(source: string) {
  return exec(
    process.execPath,
    [
      "--import",
      "tsx",
      "--import",
      "react-native-sim-prototype/src/register.mjs",
      "--input-type=module",
      "-e",
      source,
    ],
    { cwd: new URL("../", import.meta.url), timeout: 10_000 },
  );
}

test("inventory C01: the installed package has no public runtime entry", async () => {
  await assert.rejects(
    run(
      'import { mount } from "react-native-sim-prototype"; console.log(mount)',
    ),
    /ERR_MODULE_NOT_FOUND/,
  );
});

test("inventory C02: extensionless application imports select generic rather than iOS", async () => {
  const { stdout } = await run('import "./probes/platform-entry.ts"');

  assert.equal(stdout.trim(), "generic");
});

test("inventory C06: application PNG assets are not handled by the navigation icon rule", async () => {
  await assert.rejects(
    run('import "./probes/logo.png"'),
    /ERR_UNKNOWN_FILE_EXTENSION/,
  );
});
