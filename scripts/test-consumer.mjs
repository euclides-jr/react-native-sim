import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = mkdtempSync(
  path.join(tmpdir(), "react-native-sim-artifact-"),
);
const consumer = path.join(temporary, "fixtures/consumer");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(args, cwd = consumer) {
  execFileSync(npm, args, { cwd, stdio: "inherit" });
}

try {
  const packed = JSON.parse(
    execFileSync(npm, ["pack", "--json", "--pack-destination", temporary], {
      cwd: root,
      encoding: "utf8",
    }),
  );

  cpSync(path.join(root, "fixtures/consumer"), consumer, {
    recursive: true,
    filter: (filename) => path.basename(filename) !== "node_modules",
  });
  const manifestPath = path.join(consumer, "package.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

  manifest.devDependencies["react-native-sim-prototype"] =
    `file:${path.join(temporary, packed[0].filename)}`;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  // npm updates the copied lockfile for the archive dependency; never edit a lockfile.
  run(["install", "--ignore-scripts", "--no-audit", "--no-fund"]);
  run(["run", "typecheck"]);
  run(["run", "test:node"]);
  run(["test"]);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
