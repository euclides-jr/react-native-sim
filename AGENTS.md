# Project guidance

## Scope and entry points

This is a Node-based React Native flow simulator, not a mobile app or a replacement
for a native runtime. Read [the compatibility contract](docs/compatibility.md)
before changing simulated behavior. Installed React Native types expose more APIs
than this runtime supports.

- `src/engine.ts`: serializable snapshot/query contract.
- `src/runtime.tsx`: React host-tree snapshots and synthetic interactions.
- `src/register.mjs`: explicit process bootstrap and module resolution.
- `src/simulation.ts`, `src/context.ts`: isolated lifetimes and async context;
  `src/native-module-registry.ts`, `src/scheduler.ts`, `src/scheduling.ts` implement
  per-simulation module instances and virtual global timers.
- `src/compat/`: bounded platform adapters and fixed fixtures.
- `examples/navigation-app.tsx`: application fixture importing public packages;
  type checked and linted alongside the implementation.
- `test/compatibility.test.tsx`: package-import and unsupported-operation contracts.
- `test/flow.test.tsx`: official React Navigation integration.
- `bench/`: standalone synthetic benchmarks and local result artifacts;
  `docs/performance-baseline.md` records methodology and backend tradeoffs.

## Working rules

- Inspect the installed dependency source and lockfile before inferring upstream
  behavior. Check React, reconciler, renderer, and navigation compatibility together
  when changing their versions. Do not copy APIs from another major version.
- Keep React Navigation real. Import its packages directly; do not replace the
  navigator with a custom state machine or add re-export-only wrappers.
- Keep the engine independent of React, native modules, and bootstrap side effects.
  Snapshots and query results must not expose mutable engine state. IDs are local
  to a snapshot; do not retain them across commits.
- Keep module interception explicit and narrow. Verify which implementation
  actually loads; executing the native JS view with adapters is not evidence that
  UIKit or Android native screens ran. Do not hand-edit `node_modules` or generated
  lockfiles.
- Unsupported behavior must fail clearly or remain explicitly documented as a
  fixture. Do not add blanket native-module mocks, empty successful fallbacks, or
  dummy browser globals just to make a test pass.
- Own React updates and async `act()` inside runtime APIs. Tests await actions and
  close mounts in `finally`; do not suppress act warnings to hide pending updates.
- Advance app timers with `advanceTime()` or bounded `runAllTimers()`, not real
  sleeps. Actions await dispatch, not completion of timer-backed async handlers.
  Keep host/React-internal timers outside the simulated queue.
- Native module registrations use factories for fresh per-simulation state. Keep
  import-time spec lookup inside `createSimulator().run()` and reject unsupported
  modules/methods rather than adding successful empty implementations.
- Keep query visibility, accessibility, and pixel rendering distinct. Hidden
  subtrees must stay unqueryable and non-interactive under the documented contract.
- For a semantic bug or new compatibility surface, add an observable regression
  at the lowest useful layer. Use package imports for integration evidence. Keep
  existing contracts passing and update `docs/compatibility.md` with support changes.
- Search all callers when renaming or deleting APIs or files. Preserve direct,
  relative library imports and existing ESLint/Prettier spacing conventions.
- Use npm and the checked-in lockfile. Do not migrate tooling, broaden support,
  start device builds, or add publication machinery as incidental cleanup.

## Validation

`npm ci` installs dependencies. `npm run check` runs lint, formatting, strict source
type checking, and all tests. CI runs on Node 22, 24, and 26.

For focused runtime tests, preserve bootstrap order:

```sh
node --import tsx --import ./src/register.mjs --test test/flow.test.tsx
```

`npm run test:engine` needs no installed dependencies. Use `npm run lint:fix` and
`npm run format` for automated fixes. In environments configured with RTK, prefix
shell commands with `rtk`.

## Project skills

Read the matching skill when the task needs its workflow:

- [sim-compatibility](.agents/skills/sim-compatibility/SKILL.md): adapters, resolver
  failures, upstream dependency upgrades, and navigation compatibility.
- [sim-runtime-testing](.agents/skills/sim-runtime-testing/SKILL.md): interaction,
  query, async scheduling, cleanup, and snapshot regression work.

[Research and attribution](docs/agent-guidance.md) explains the upstream sources
and which practices were adapted rather than copied.
