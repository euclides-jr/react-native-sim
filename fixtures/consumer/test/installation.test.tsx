import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("the consumer uses an installed copy and shares its React with the runtime", () => {
  const runtime = import.meta
    .resolve("react-native-sim-prototype/src/runtime.tsx");
  const requireRuntime = createRequire(runtime);
  const requireConsumer = createRequire(import.meta.url);
  const path = fileURLToPath(runtime);

  assert.equal(
    realpathSync(path),
    path,
    "the runtime must not be a source symlink",
  );
  assert.ok(
    path.includes(
      "/fixtures/consumer/node_modules/react-native-sim-prototype/",
    ),
  );
  assert.equal(
    requireRuntime.resolve("react"),
    requireConsumer.resolve("react"),
  );
  assert.equal(
    requireRuntime.resolve("@react-navigation/native"),
    requireConsumer.resolve("@react-navigation/native"),
  );
  for (const dependency of [
    "babel-jest",
    "jest-environment-node",
    "@babel/plugin-transform-dynamic-import",
  ]) {
    assert.ok(
      requireRuntime
        .resolve(dependency)
        .includes("/fixtures/consumer/node_modules/"),
      `${dependency} must be installed in the consumer rather than borrowed from the checkout`,
    );
  }
});
