import React, { useMemo, useState } from "react";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { cpus, release, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import { MemoryEngine, type Engine, type View } from "../src/engine.ts";
import { mount, ViewHost, Text, Pressable } from "../src/runtime.tsx";

const args = process.argv.slice(2);
let samples = 50;
let warmup = 10;
let output: string | undefined;
let suite = "all";

for (let index = 0; index < args.length; index++) {
  const flag = args[index];
  const value = args[++index];

  if (!value) throw new Error(`Missing value for ${flag}`);
  if (flag === "--output") output = value;
  else if (flag === "--samples") samples = Number(value);
  else if (flag === "--warmup") warmup = Number(value);
  else if (flag === "--suite") suite = value;
  else throw new Error(`Unknown option: ${flag}`);
}

if (!["all", "engine", "runtime"].includes(suite))
  throw new Error("suite must be all, engine, or runtime");

for (const [name, value] of Object.entries({ samples, warmup })) {
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`${name} must be a positive integer`);
}

type Phases = {
  commitMs: number;
  findMs: number;
  commits: number;
  finds: number;
};

type Result = {
  scenario: string;
  nodes: number;
  samples: number;
  meanMs: number;
  p50Ms: number;
  p95Ms: number;
  minMs: number;
  maxMs: number;
  phases?: Phases & { engineSharePercent: number };
};

const results: Result[] = [];
let checksum = 0;

function summarize(
  scenario: string,
  nodes: number,
  times: number[],
  phases?: Phases[],
): void {
  const sorted = [...times].sort((a, b) => a - b);
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const percentile = (fraction: number) => {
    const position = (sorted.length - 1) * fraction;
    const lower = Math.floor(position);

    return (
      sorted[lower] +
      (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower)
    );
  };

  const meanMs = mean(times);
  const measuredPhases = phases && {
    commitMs: mean(phases.map((value) => value.commitMs)),
    findMs: mean(phases.map((value) => value.findMs)),
    commits: mean(phases.map((value) => value.commits)),
    finds: mean(phases.map((value) => value.finds)),
  };

  results.push({
    scenario,
    nodes,
    samples: times.length,
    meanMs,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    minMs: sorted[0],
    maxMs: sorted.at(-1)!,
    ...(measuredPhases && {
      phases: {
        ...measuredPhases,
        engineSharePercent:
          (100 * (measuredPhases.commitMs + measuredPhases.findMs)) / meanMs,
      },
    }),
  });
}

function measureSync(
  scenario: string,
  nodes: number,
  operation: () => void,
): void {
  for (let index = 0; index < warmup; index++) operation();
  const times: number[] = [];

  for (let index = 0; index < samples; index++) {
    const start = performance.now();

    operation();
    times.push(performance.now() - start);
  }

  summarize(scenario, nodes, times);
}

function makeTree(size: number): { root: View; leaves: View[] } {
  const root: View = {
    id: 0,
    type: "Root",
    label: "root",
    hidden: false,
    children: [],
  };
  const queue = [root];

  for (let id = 1; id < size; id++) {
    const node: View = {
      id,
      type: "View",
      label: `node-${id}`,
      hidden: false,
      children: [],
    };

    queue[Math.floor((id - 1) / 10)].children.push(node);
    queue.push(node);
  }

  const leaves = queue.filter((node) => node.children.length === 0);

  for (const leaf of leaves) leaf.type = "Text";
  assert.equal(queue.length, size);

  return { root, leaves };
}

class ProfiledEngine implements Engine {
  private inner = new MemoryEngine();
  phases: Phases = { commitMs: 0, findMs: 0, commits: 0, finds: 0 };

  resetPhases() {
    this.phases = { commitMs: 0, findMs: 0, commits: 0, finds: 0 };
  }

  commit(root: View) {
    const start = performance.now();

    this.inner.commit(root);
    this.phases.commitMs += performance.now() - start;
    this.phases.commits++;
  }

  find(label: string): View {
    const start = performance.now();
    const result = this.inner.find(label);

    this.phases.findMs += performance.now() - start;
    this.phases.finds++;

    return result;
  }

  reset() {
    this.inner.reset();
  }
}

async function measureRuntime(
  scenario: string,
  nodes: number,
  engine: ProfiledEngine,
  operation: () => Promise<void>,
): Promise<void> {
  for (let index = 0; index < warmup; index++) await operation();
  const times: number[] = [];
  const phases: Phases[] = [];

  for (let index = 0; index < samples; index++) {
    engine.resetPhases();
    const start = performance.now();

    await operation();
    times.push(performance.now() - start);
    phases.push({ ...engine.phases });
  }

  summarize(scenario, nodes, times, phases);
}

function Fixture({ leaves }: { leaves: number }) {
  const [value, setValue] = useState(0);
  const content = useMemo(
    () =>
      Array.from({ length: leaves }, (_, index) => (
        <Text key={index}>{`Static ${index}`}</Text>
      )),
    [leaves],
  );

  return (
    <ViewHost>
      {content}
      <Text>{`Value ${value}`}</Text>
      <Pressable
        accessibilityLabel="Update"
        onPress={() => setValue((current) => current + 1)}
      />
      <Pressable
        accessibilityLabel="Batch ten"
        onPress={() => {
          for (let index = 0; index < 10; index++)
            setValue((current) => current + 1);
        }}
      />
    </ViewHost>
  );
}

for (const nodes of [100, 1000, 10000]) {
  console.log(
    `Measuring ${nodes} snapshot nodes / ${nodes} static React leaves...`,
  );
  if (suite !== "runtime") {
    {
      const { root, leaves } = makeTree(nodes);
      const engine = new MemoryEngine();

      measureSync("engine/commit", nodes, () => engine.commit(root));
      assert.equal(engine.find("root").id, 0);
      const leaf = leaves.at(-1)!;

      measureSync("engine/find-leaf", nodes, () => {
        checksum += engine.find(leaf.label!).id;
      });
      measureSync("engine/find-root", nodes, () => {
        checksum += engine.find("root").children.length;
      });
    }

    for (const [scenario, changes, commits] of [
      ["engine/mutate-one", 1, 1],
      ["engine/ten-separate-commits", 10, 10],
      ["engine/ten-one-commit", 10, 1],
    ] as const) {
      const { root, leaves } = makeTree(nodes);
      const engine = new MemoryEngine();

      measureSync(scenario, nodes, () => {
        for (let index = 0; index < changes; index++) {
          leaves[index].hidden = !leaves[index].hidden;
          if (commits === changes) engine.commit(root);
        }

        if (commits !== changes) engine.commit(root);
      });
      assert.equal(engine.find("root").id, 0);
    }
  }

  if (suite === "engine") continue;

  const engine = new ProfiledEngine();
  const app = await mount(<Fixture leaves={nodes} />, engine);
  let expected = 0;
  // React hosts: N static Text nodes + View + value Text + two Pressables.
  const hosts = nodes + 4;

  try {
    await measureRuntime("runtime/query", hosts, engine, async () => {
      checksum += app.visible(`Static ${nodes - 1}`).id;
    });
    await measureRuntime("runtime/update-one", hosts, engine, async () => {
      await app.press("Update");
      expected++;
    });
    await measureRuntime(
      "runtime/batch-ten-state-updates",
      hosts,
      engine,
      async () => {
        await app.press("Batch ten");
        expected += 10;
      },
    );
    assert.equal(app.visible(`Value ${expected}`).type, "Text");
  } finally {
    await app.close();
  }
}

const report = {
  measuredAt: new Date().toISOString(),
  runtimeRevision: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  runtimeDirty:
    execFileSync("git", ["status", "--porcelain", "--", "src"], {
      encoding: "utf8",
    }).trim() !== "",
  node: process.version,
  platform: process.platform,
  architecture: process.arch,
  osRelease: release(),
  cpu: cpus()[0]?.model,
  logicalCpus: cpus().length,
  memoryGiB: totalmem() / 1024 ** 3,
  samples,
  warmup,
  suite,
  checksum,
  methodology:
    "Serial warmed individual operations; real performance.now; no forced GC; engine tree includes synthetic root; runtime node counts exclude synthetic root. Runtime phase timings instrument engine calls only; the remainder combines snapshot traversal, React/act, and harness overhead. No native backend or incremental mutation API is measured.",
  results,
};

console.table(
  results.map((result) => ({
    scenario: result.scenario,
    nodes: result.nodes,
    "p50 ms": result.p50Ms.toFixed(3),
    "p95 ms": result.p95Ms.toFixed(3),
    "engine mean %": result.phases?.engineSharePercent.toFixed(1) ?? "-",
    "commits/op": result.phases?.commits ?? "-",
  })),
);

if (output) {
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  console.log(`Results saved to ${output}`);
}
