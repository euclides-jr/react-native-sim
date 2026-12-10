# Project guidance

## Scope and entry points

React Native Sim provides scoped platform services for React Native Testing
Library v14. Use the standard React Native Jest preset for application tests.
Read the [platform compatibility contract](docs/compatibility.md) before
changing scoped behavior.

- `src/simulation.ts` and `src/context.ts` own per-scope lifetimes and async
  context. The native module registry and scheduler hold scoped state.
- `src/compat/` contains platform adapters. Use selective interception for
  RNTL application tests.
- `experiments/rntl-v14/` contains the Jest integration and reference tests.
  RNTL owns the render root, queries, and UI interaction lifecycle.
- `examples/` contains application fixtures that use normal RN and React
  Navigation package imports.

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
type checking, and package tests. Run `npm run test:rntl` for the RNTL integration. CI runs
on Node 22, 24, and 26.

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

[Contributor references](docs/agent-guidance.md) link the upstream guidance
and local workflows.
