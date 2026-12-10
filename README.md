# React Native Sim — experimental prototype

A Node.js application-flow simulator, not a drop-in React Native replacement yet.

## Run

Node 22.15+ or Node 24+: `npm ci` installs the locked dependencies. `npm test` runs the engine, compatibility contracts, runtime regression tests, and example navigation flow. `npm run typecheck` checks the source and tests in strict mode. `npm run test:engine` runs the dependency-free engine tests without installing dependencies.

The React adapter uses [`test-renderer`](https://github.com/mdjastrzebski/test-renderer) 1.1.0, matching React 19.1's reconciler compatibility line. It renders with `createRoot()` and flushes updates with React's async `act()`.

## Development checks

Development tooling requires Node 22.15+ or Node 24+. Run `npm run check` for lint,
formatting, strict TypeScript checking, and all tests.
Use `npm run lint:fix` for automatic lint fixes and `npm run format` to format files.
The individual checks are `npm run lint`, `npm run format:check`,
`npm run typecheck`, and `npm test`.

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
- `src/register.mjs`: Node module-resolution hooks for the simulation adapters and React Navigation's native container hooks; registered before application imports.
- `src/compat/`: React Native host primitives and the fixed safe-area fixture needed by the navigator.
- `test/flow.test.tsx`: typed Start → Form → Done → Back flow using standard package imports and real navigation hooks; checks route parameters, hidden screens, and retained form state.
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
Use `screenOptions={{ headerShown: false, animation: "none" }}` for the supported
headless navigation contract. The example uses these imports directly rather than
substituting a local navigator.

## Limitations

React Native compatibility covers a small, tested headless surface, not the full
platform. The official navigator uses its portable JS view under Node; it does not
exercise iOS/Android native-stack implementations or `react-native-screens`.
Safe-area values are fixed fixtures. No native module registry, hardware-event
delivery, native transitions, network interception, layout, gestures, native refs,
or async waiting yet. IDs are snapshot-local; events call handlers directly, not
the RN responder system. Unsupported exports and deep imports fail; native URL
operations and animated transitions throw. No performance claims. React Native's
installed types describe a broader API than the simulator implements, so the
compatibility contracts define the supported runtime behavior.

## Next milestone

1. **Done:** Run the tests and strict type checking in GitHub Actions CI, along with lint and formatting checks, on Node 22, 24, and 26.
2. **Done:** Add React Native module resolution and compatibility contracts; use real NavigationContainer and navigator, not the custom stack. Verified by package-import contracts and the official native-stack flow with React Navigation hooks.
3. Add focus/blur and native back events, safe area and screens adapters; test real application imports.
4. Add native module registry and deterministic scheduling; fail on unsupported modules.
5. Benchmark snapshot and mutation costs; consider napi-rs implementation of Engine, with batched mutations and stable IDs only if profiling warrants it.
