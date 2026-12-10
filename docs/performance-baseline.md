# Snapshot and mutation benchmark

Baseline measured 2026-12-10T07:22:18.552Z against runtime commit `c0a2d1e`.
Host: Apple M4 Pro, 12 logical CPUs, 24 GiB RAM,
Darwin 27.0.0 arm64, Node v26.0.0. Runtime sources were clean; only
the benchmark and reporting/tooling files were added or changed.

## Method

Two independent serial runs, each with 10 warmup operations and 50 measured
individual operations per scenario. Times below are wall milliseconds from
`node:perf_hooks`' real clock, not the simulator's virtual clock. p50 and p95 use
linear interpolation of sorted samples. No forced GC, CPU affinity, confidence
interval, or controlled thermal/background-load setup. These are local synthetic
observations, not a performance budget or device benchmark.

- Engine fixtures are breadth-10 trees of exactly 100, 1,000, or 10,000 nodes,
  including the synthetic root. Their shape and payload match the current `View`
  fields. Commit timing excludes fixture generation.
- A single mutation flips one input leaf flag then commits the whole tree.
  Ten-change cases flip ten leaves, committing after each or once at the end.
  This is caller-side amortization of full commits, not an incremental Engine API.
- Runtime fixtures have N memoized static Text hosts plus a View, value Text,
  and two Pressables: N + 4 hosts, excluding the synthetic root. Mounting is
  outside latency samples. Updates increment state; the ten-update case issues
  ten functional setState calls in one event. Final rendered state is asserted.
- Runtime phase instrumentation times the actual Engine commit/find calls.
  Percentages are ratios of means, not percentages of the p50. The remainder
  includes traversal, React/act, and instrumentation/harness costs. Engine and
  runtime fixtures have different shapes; do not subtract their timings.

## Engine results: first run

| Nodes  | Commit p50 / p95 | Leaf lookup p50 | Root lookup p50 | One mutation + commit p50 |
| ------ | ---------------- | --------------- | --------------- | ------------------------- |
| 100    | 0.044 / 0.054    | 0.004           | 0.055           | 0.041                     |
| 1,000  | 0.427 / 0.492    | 0.010           | 0.492           | 0.423                     |
| 10,000 | 4.504 / 5.167    | 0.078           | 5.011           | 4.404                     |

## Runtime results: first run

| Hosts  | Query p50 | One update p50 / p95 | Ten state updates p50 | Engine share of mean one-update time |
| ------ | --------- | -------------------- | --------------------- | ------------------------------------ |
| 104    | 0.079     | 0.253 / 0.326        | 0.257                 | 42.0%                                |
| 1,004  | 0.645     | 1.352 / 1.476        | 1.353                 | 70.5%                                |
| 10,004 | 7.291     | 15.862 / 18.670      | 15.146                | 72.9%                                |

At 10,000 nodes, ten separate commits took **44.550 ms** p50; ten
changes followed by one commit took **4.503 ms** (9.9× less time
for this synthetic commit workload). No stable IDs or Rust implementation were
introduced. React already batches the ten setState calls inside one event;
that case still makes the same two runtime snapshot commits as a one-state update.

The independent repeat measured commit p50 at 4.449 ms and runtime update
p50 at 14.593 ms, versus 15.862 ms in the first run.
The overall copying/batching pattern repeated, but runtime tails vary with GC
and environment. Do not turn these numbers into CI thresholds.

## CPU evidence and backend decision

A separate runtime-only V8 CPU profile includes startup, fixture mounts, and
warmup, so its pooled shares are not per-scenario latency fractions. Profiled
timings are not used in the baseline tables.

| Sample attribution                             | Share |
| ---------------------------------------------- | ----- |
| engine commit (inclusive)                      | 62.3% |
| snapshot construction excluding engine         | 19.4% |
| React/reconciler/test-renderer excluding above | 7.2%  |
| garbage collection                             | 5.5%  |
| other including startup, fixtures, and harness | 4.8%  |
| engine find (inclusive)                        | 0.6%  |
| idle                                           | 0.2%  |

The largest merged self-time frame is `structuredClone` in Node internals
(62.3% of the profile). Engine lookup is much smaller than full snapshot
copying and JS snapshot construction. Runtime queries commit a fresh full tree;
runtime actions commit before lookup and again after React settles.

**Decision: defer napi-rs and stable-ID implementation for now.** The large-tree
engine share warrants further investigation, but this run measures no native
backend, FFI crossing, or serialization/marshalling cost. A direct backend rewrite
cannot be assumed to remove full-tree copying at that boundary.

The next useful experiment is a JS baseline that reduces repeated full snapshots
or introduces an incremental/batched ownership protocol. Preserve fresh queries,
input/query-result isolation, hidden-screen behavior, and async updates. Stable
IDs become relevant if that protocol requires them; a native implementation should
then be compared end to end using the same contracts and conversion costs. No
production optimization or engine contract change was made by this benchmark.

## Reproduce

```sh
npm run benchmark
npm run benchmark -- --samples 50 --warmup 10 --suite all --output /tmp/react-native-sim-results.json
npm run benchmark -- --suite engine
```

Capture and summarize the optional runtime CPU profile:

```sh
mkdir -p /tmp/react-native-sim-benchmark
node --cpu-prof --cpu-prof-dir=/tmp/react-native-sim-benchmark --cpu-prof-name=runtime.cpuprofile --import tsx --import ./src/register.mjs bench/benchmark.tsx --suite runtime --output /tmp/react-native-sim-benchmark/runtime-timings.json
node bench/summarize-profile.mjs /tmp/react-native-sim-benchmark/runtime.cpuprofile /tmp/react-native-sim-benchmark/runtime-timings.json /tmp/react-native-sim-benchmark/summary.json
```

Recorded artifacts:

- [First-run metrics](../bench/results/2026-12-10-node26.json)
- [Independent-repeat metrics](../bench/results/2026-12-10-node26-repeat.json)
- [Runtime CPU-profile summary](../bench/results/2026-12-10-runtime-profile-summary.json)

The raw CPU profile remains in `/tmp/react-native-sim-benchmark/runtime.cpuprofile`
on the benchmark host; it is intentionally not checked in. The summary script
records the attribution rules and strips machine-specific source paths.
