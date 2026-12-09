# React Native Sim — experimental prototype

A Node.js application-flow simulator, not a drop-in React Native replacement yet.

## Run

Node 22+: `npm ci` installs the locked dependencies. `npm test` runs the engine, runtime regression tests, and example navigation flow. `npm run typecheck` checks the source and tests in strict mode. `npm run test:engine` runs the dependency-free engine tests without installing dependencies.

The React adapter uses [`test-renderer`](https://github.com/mdjastrzebski/test-renderer) 1.1.0, matching React 19.1's reconciler compatibility line. It renders with `createRoot()` and flushes updates with React's async `act()`.

## Development checks

Development tooling requires Node 22.13+ or Node 24+. Run `npm run check` for lint,
formatting, strict TypeScript checking, and all tests.
Use `npm run lint:fix` for automatic lint fixes and `npm run format` to format files.
The individual checks are `npm run lint`, `npm run format:check`,
`npm run typecheck`, and `npm test`.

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

- `src/engine.ts`: serializable tree, visibility-aware queries, replaceable Engine contract.
- `src/runtime.tsx`: React adapter over the renderer's host tree, synthetic press and text change, host snapshots after interactions; nested text labels and read-only input enforcement.
- `src/navigation.tsx`: actual React Navigation StackRouter with a minimal custom React stack; not NavigationContainer or native-stack compatibility.
- `test/flow.test.tsx`: Start → Form → Done → Back, passing route parameters and checking hidden screens.

## Limitations

Example imports local host primitives, not react-native. No native module registry, real navigation hooks, lifecycle events, network interception, layout, gesture simulation or async waiting yet. IDs are snapshot-local; events call handlers directly, not the RN responder system. Unsupported interactions throw. The engine is a snapshot query layer, not a complete native platform. No performance claims.

## Next milestone

1. Run the tests and strict type checking in CI.
2. Add React Native module resolution and compatibility contracts; use real NavigationContainer and navigator, not the custom stack.
3. Add focus/blur and native back events, safe area and screens adapters; test real application imports.
4. Add native module registry and deterministic scheduling; fail on unsupported modules.
5. Benchmark snapshot and mutation costs; consider napi-rs implementation of Engine, with batched mutations and stable IDs only if profiling warrants it.
