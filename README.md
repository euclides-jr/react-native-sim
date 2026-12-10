# React Native Sim — experimental prototype

A Node.js application-flow simulator, not a drop-in React Native replacement yet.

An opt-in [Jest integration](docs/jest.md) now supports the installed consumer on
Jest 30.5.2. Use the `react-native-sim-prototype/jest` preset, register app-native factories once
with configure in shared Jest setup, and render through
`react-native-sim-prototype/jest/runtime`. Static spec handles, provider wrappers,
and automatic cleanup work without per-test bootstrap or Node preload flags.

## Run

Node 22.24+ or Node 24.24+: `npm ci` installs the locked dependencies. `npm test` runs the engine, compatibility contracts, runtime regression tests, and example navigation flow. `npm run typecheck` checks the source and tests in strict mode. `npm run test:engine` runs the dependency-free engine tests without installing dependencies. Older releases such as Node 22.15 and 24.0 fail when combining the tsx and synchronous module loaders.

The React adapter uses [`test-renderer`](https://github.com/mdjastrzebski/test-renderer) 1.1.0, matching React 19.1's reconciler compatibility line. It renders with `createRoot()` and flushes updates with React's async `act()`.

## Development checks

Development tooling requires Node 22.24+ or Node 24.24+. Run `npm run check` for lint,
formatting, strict TypeScript checking, and all tests.
Use `npm run lint:fix` for automatic lint fixes and `npm run format` to format files.
The individual checks are `npm run lint`, `npm run format:check`,
`npm run typecheck`, `npm test`, `npm run test:jest`, and `npm run test:consumer`.
The simulator owns the Jest diagnostics in test/jest; the external consumer
demonstrates shared setup and application assertions without engine instrumentation.

[GitHub Actions CI](https://github.com/euclides-jr/react-native-sim/actions/workflows/ci.yml)
runs these checks on Ubuntu with Node 22, 24, and 26 for pushes to `main` and pull
requests. It installs dependencies from the lockfile with `npm ci` and caches npm
downloads. The workflow can also be started manually from the Actions tab.

ESLint uses recommended JavaScript and TypeScript rules plus the React Hooks rules
for this Node-based renderer and its tests. Explicit `any` remains allowed for the
prototype's dynamic host and screen props; unused bindings are errors, with an
underscore prefix allowed for intentionally unused bindings. Prettier handles
formatting with two spaces, double quotes, semicolons, trailing commas, and LF
line endings. `eslint-config-prettier` disables conflicting lint formatting rules.
Generated output, coverage, and dependencies are excluded from both tools;
Prettier also leaves the generated lockfile alone.

ESLint also enforces blank lines after the import section, between declarations
and implementation, before returns, around functions and types, after control-flow
blocks, and between multiline class members. Consecutive imports and variable
declarations can stay grouped. These spacing rules use ESLint Stylistic and are
autofixable with `npm run lint:fix`; Prettier preserves their blank lines.

## Architecture

Contributor and agent workflows are in [AGENTS.md](AGENTS.md). The
[guidance research](docs/agent-guidance.md) records the Callstack and Software
Mansion sources behind the project's compatibility and runtime-testing skills.

- `src/engine.ts`: serializable tree, visibility-aware queries, replaceable Engine contract.
- `src/runtime.tsx`: React adapter over the renderer's host tree, synthetic press and text change, host snapshots after interactions; nested text labels and read-only input enforcement.
- `src/simulation.ts`, `src/context.ts`: per-simulation lifetime and async context for native modules, scheduling, and back events.
- `src/native-module-registry.ts`, `src/scheduler.ts`, `src/scheduling.ts`: lazy module factories and an explicitly advanced virtual timer queue; host timers stay real outside simulation context.
- `src/register.mjs`: Node module-resolution hooks for the simulation adapters and React Navigation's native container hooks; registered before application imports.
- `src/compat/`: React Native hosts, per-mount back subscriptions, injectable safe-area contexts, and a bounded screens adapter.
- `examples/navigation-app.tsx`: typed application using public React Native, safe-area, and React Navigation imports, without importing simulator code.
- `test/flow.test.tsx`: application flow, focus/blur and focus-effect cleanup, hardware back, state retention, native JS view selection, and isolation between mounts.
- `test/back-handler.test.tsx`, `test/safe-area.test.tsx`, `test/screens.test.tsx`: adapter behavior and unsupported-operation regressions.
- `examples/native-module-app.tsx`, `examples/native-storage.ts`: normal application/spec imports using an async native module, exercised by `test/native-modules.test.tsx`.
- `test/compatibility.test.tsx`: executable module-resolution and adapter contracts. See [the supported compatibility surface](docs/compatibility.md).

## React Native imports and navigation

Run application tests with the same registration as `npm test`:

```sh
node --import tsx --import ./src/register.mjs --test test/flow.test.tsx
```

The hooks must load before any application or navigation module. Application code
can import `View`, `Text`, `Pressable`, and `TextInput` from `react-native`,
`NavigationContainer` from `@react-navigation/native`, and
`createNativeStackNavigator` from `@react-navigation/native-stack`.
Use `screenOptions={{ headerShown: false, animation: "none", gestureEnabled: false }}` for the supported
headless navigation contract. The example uses these imports directly rather than
substituting a local navigator.

Each mounted app exposes `await app.back()` to inject an Android-style hardware
back event into that mount only. It returns whether a handler consumed it; an
unhandled root back returns `false` without exiting Node. Subscriptions run newest
first and are cleared on close.

`await app.setSafeArea({ frame, insets })` delivers a simulated insets event to
the app's safe-area provider. With multiple providers, pass the target provider's
accessibility label as a second argument. Context consumers and `SafeAreaView`
spacing update inside `act()`. See [the contract](docs/compatibility.md) for the
supported edge modes and restrictions.

## Native modules and virtual time

`mount(element, { nativeModules })` accepts named factories for simulated native
modules; `mount(element, engine)` remains supported. `NativeModules` and
`TurboModuleRegistry` resolve the active simulation's instances. Required missing
modules and methods throw; optional `TurboModuleRegistry.get()` lookups return
`null`.

For native specs that perform lookup during import, create a simulator first,
then import the app inside `simulator.run()`. See the
[registration example and scheduling contract](docs/compatibility.md#native-module-registration).

Timers created in app context are virtual. Use `await app.advanceTime(ms)` or
`await app.runAllTimers()` to execute queued work; `app.now()` and
`app.pendingTimers()` inspect the clock. Each callback flushes React updates before
the next deadline. Async event handlers are invoked without waiting for their
eventual completion: await the action to flush dispatch, then advance time for any
timer-backed result. Closing clears timers, subscriptions, and module instances.

## Benchmarks

`npm run benchmark` measures full snapshot commits, queries, synthetic mutations,
and end-to-end React actions at 100, 1,000, and 10,000 nodes. Defaults are ten warmup
operations and fifty measured operations per scenario. Use `-- --suite engine`
or `-- --suite runtime` for a subset, and `-- --output /tmp/results.json` to save
machine-readable metrics. Timing uses the real wall clock, not virtual app time.

[The recorded baseline and CPU analysis](docs/performance-baseline.md) document
two local runs, methodology, limitations, and the decision to defer napi-rs until
a snapshot/batching protocol experiment is measured. Benchmarks are informational;
CI continues to check correctness without machine-specific timing thresholds.

## Limitations

React Native compatibility covers a small, tested headless surface, not the full
platform. The official navigator's `NativeStackView.native.js` runs against a
headless screens adapter; UIKit, Android native screens, and real hardware do not
run. Focus/blur and focus-effect cleanup come from real React Navigation. Safe-area
metrics are fixtures or injected events, not device measurements. Native headers,
transitions, modals, gestures, freezing, and layout remain unsupported, as do
actual native bindings, URL delivery, network interception, native refs, and async
query waiting. Registered modules are explicit JS implementations, not native code.
The virtual timer clock does not replace Date/performance clocks, host I/O, or the
entire JS event loop.
IDs are snapshot-local; press and text actions call handlers directly, not
the RN responder system. Unsupported exports and deep imports fail; native URL
operations and animated transitions throw. Only the documented local synthetic
baseline has been measured; no native/device speedup is claimed. React Native's
installed types describe a broader API than the simulator implements, so the
compatibility contracts define the supported runtime behavior.

## Next milestone

The [application integration testing implementation plan](docs/implementation-plan.md)
defines milestones 6–14 and their completion gates. Isolation and compatibility are next, followed by snapshot optimization.

1. **Done:** Run the tests and strict type checking in GitHub Actions CI, along with lint and formatting checks, on Node 22, 24, and 26.
2. **Done:** Add React Native module resolution and compatibility contracts; use real NavigationContainer and navigator, not the custom stack. Verified by package-import contracts and the official native-stack flow with React Navigation hooks.
3. **Done:** Add focus/blur and simulated hardware back events, safe-area and screens adapters; verify real application imports, focus cleanup, state retention, and mount isolation. Native rendering and transitions remain outside the headless contract.
4. **Done:** Add scoped native module factories, NativeModules/TurboModuleRegistry lookup, and deterministic global timer/frame scheduling with explicit advancement, cancellation, bounded draining, and cleanup. Unsupported required modules and methods fail explicitly.
5. **Done:** Benchmark snapshot and mutation costs with independent repeats and CPU profiling. Full-snapshot copies dominate; defer napi-rs and stable IDs pending a measured incremental/batched protocol experiment. See [the baseline](docs/performance-baseline.md).
6. **Fixture implemented:** Add a separate npm consumer, installation/bootstrap smoke tests, and an executable [compatibility inventory](docs/consumer-compatibility.md). An independently developed second pilot is still outstanding; no existing-app adoption claim is made.
7. **Implemented:** Add required Jest integration through a public preset/runtime entry, with verified resolution, transforms, mocks, timer ownership, teardown, and consumer tests run by Jest. See the Jest contract for supported versions and limitations.
8. **Implemented:** Simplify setup/bootstrap with configure/render, shared app helpers, provider wrappers, static native-spec handles, and automatic cleanup. Ordinary tests use familiar Jest patterns; diagnostics stay in contract tests. The consumer also verifies coexistence with the actual RN Jest preset.
9. **Implemented:** Add public Node/engine/bootstrap/type exports, shared iOS file selection, package entries, configured aliases/assets, and packed-archive consumer validation. See [the loading contract](docs/loading.md).
10. **Implemented:** Add role/name and test ID queries, assertions, bounded async observation, and diagnostics. See [the query contract](docs/compatibility.md#queries-and-async-observation).
11. **Implemented:** Add bounded FlatList rendering, TextInput interactions, and process-selected iOS/Android fixtures. The packaged consumer runs the form and list/detail flow.
12. **Implemented:** Restore sessions, retry or cancel requests, and exercise inbound links through the packaged consumer.
13. **Next:** Expand isolation and compatibility evidence.

Run `npm run test:consumer` to pack the library and install its archive in a
temporary consumer outside the checkout, then check types and run its tests.
The command is included in `npm run check` and CI. Consumer setup uses public
package entries, shared native registration, and small render helpers.
