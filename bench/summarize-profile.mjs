import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const [profilePath, timingsPath, outputPath] = process.argv.slice(2);

if (!profilePath || !timingsPath || !outputPath) {
  throw new Error(
    "Usage: node bench/summarize-profile.mjs profile.cpuprofile timings.json summary.json",
  );
}

const profile = JSON.parse(readFileSync(profilePath, "utf8"));
const timings = JSON.parse(readFileSync(timingsPath, "utf8"));

assert.equal(timings.suite, "runtime", "Profile the runtime-only suite");
assert.equal(profile.samples.length, profile.timeDeltas.length);
const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
const parents = new Map(
  profile.nodes.flatMap((node) =>
    (node.children ?? []).map((child) => [child, node.id]),
  ),
);
const groups = new Map();
const frames = new Map();
const root = process.cwd() + "/";
let duration = 0;

function safeSource(url) {
  if (url.startsWith(root)) return url.slice(root.length);
  if (url.startsWith("file://" + root))
    return url.slice(("file://" + root).length);
  if (/^(file:|\/Users\/|\/home\/|\/private\/)/.test(url)) return "<external>";

  return url;
}

for (let index = 0; index < profile.samples.length; index++) {
  const id = profile.samples[index];
  const delta = profile.timeDeltas[index];
  const chain = [];
  let current = id;

  while (nodes.has(current)) {
    chain.push(nodes.get(current).callFrame);
    if (!parents.has(current)) break;
    current = parents.get(current);
  }

  const has = (name, file) =>
    chain.some(
      (frame) => frame.functionName === name && frame.url.includes(file),
    );
  let group;

  if (has("commit", "/src/engine.ts")) group = "engine commit (inclusive)";
  else if (has("find", "/src/engine.ts")) group = "engine find (inclusive)";
  else if (has("sync", "/src/runtime.tsx"))
    group = "snapshot construction excluding engine";
  else if (chain.some((frame) => frame.functionName === "(garbage collector)"))
    group = "garbage collection";
  else if (chain.some((frame) => frame.functionName === "(idle)"))
    group = "idle";
  else if (chain.some((frame) => frame.url.includes("/node_modules/react")))
    group = "React/reconciler/test-renderer excluding above";
  else group = "other including startup, fixtures, and harness";
  groups.set(group, (groups.get(group) ?? 0) + delta);
  duration += delta;
  const frame = nodes.get(id).callFrame;
  const source = safeSource(frame.url);
  const name = frame.functionName || "<anonymous>";
  const key = JSON.stringify([name, source]);
  const entry = frames.get(key) ?? {
    function: name,
    source,
    selfMs: 0,
    samples: 0,
  };

  entry.selfMs += delta / 1000;
  entry.samples++;
  frames.set(key, entry);
}

const summary = {
  measuredAt: timings.measuredAt,
  runtimeRevision: timings.runtimeRevision,
  node: timings.node,
  suite: timings.suite,
  samplesPerScenario: timings.samples,
  warmupPerScenario: timings.warmup,
  note: "V8 sampling of the runtime-only benchmark process, including startup, mounts, and warmup. Groups are mutually exclusive ancestry categories. Frame self times merge identical function/source names. Profiled wall times are not baseline latency. The raw CPU profile is stored outside the repository.",
  sampledDurationMs: duration / 1000,
  profileDurationMs: (profile.endTime - profile.startTime) / 1000,
  groups: [...groups]
    .sort((a, b) => b[1] - a[1])
    .map(([group, time]) => ({
      group,
      sampledMs: time / 1000,
      percent: (time / duration) * 100,
    })),
  topSelfFrames: [...frames.values()]
    .sort((a, b) => b.selfMs - a.selfMs)
    .slice(0, 20)
    .map((frame) => ({
      ...frame,
      percent: (frame.selfMs / (duration / 1000)) * 100,
    })),
};

writeFileSync(outputPath, JSON.stringify(summary, null, 2) + "\n");
console.log(`Profile summary saved to ${outputPath}`);
