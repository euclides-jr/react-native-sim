import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const load = createRequire(import.meta.url);
const { createLoader } = load("../src/loader.cjs");

test("loader rejects unsupported configuration instead of ignoring it", () => {
  for (const config of [
    { platform: "android" },
    { assets: [".svg"] },
    { aliases: { "@bad": "../outside" } },
    { aliases: [] },
  ]) {
    const root = mkdtempSync(path.join(tmpdir(), "sim-loader-"));

    try {
      writeFileSync(
        path.join(root, "react-native-sim.config.cjs"),
        `module.exports = ${JSON.stringify(config)}`,
      );
      assert.throws(() => createLoader(root), /react-native-sim.config.cjs/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test("assets require explicit configuration and aliases cannot escape their target", () => {
  const root = mkdtempSync(path.join(tmpdir(), "sim-loader-"));

  try {
    writeFileSync(
      path.join(root, "react-native-sim.config.cjs"),
      'module.exports = { aliases: { "@app": "./app" } }',
    );
    const loader = createLoader(root);

    assert.throws(
      () => loader.checkAsset(path.join(root, "logo.png")),
      /explicit assets entry/,
    );
    assert.throws(
      () => loader.prepare("@app/../../outside", root),
      /cannot escape/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
