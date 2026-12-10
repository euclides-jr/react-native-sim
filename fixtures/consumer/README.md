# External consumer fixture

This is a purpose-built application fixture with its own npm manifest, lockfile,
and strict TypeScript configuration. It is not an independently developed app.
Its application code imports React Native and React Navigation normally and has
no simulator imports or simulator-specific branches.

From the repository root, run:

```sh
npm run test:consumer
```

This installs locked consumer dependencies, checks application/test types, and
runs the consumer's Node inventory and Jest projects. In RTK environments, prefix commands with `rtk`.
The root `npm run check` and CI run this command too.

The consumer installs the repository through `file:../..` with `install-links=true`.
npm copies the package rather than symlinking the source checkout. A smoke test
checks the installed runtime path and shared React/navigation resolution. A fresh
`npm ci` is intentional: it refreshes the installed copy after runtime edits.
The simulator remains a development dependency, separate from app dependencies.
No package is published and no device build is started.

Tests temporarily import `react-native-sim-prototype/src/runtime.tsx` and preload
`react-native-sim-prototype/src/register.mjs`. These installed source subpaths are
an interim Node inventory setup. The Jest project uses the public preset and
runtime entries documented in [the Jest contract](../../docs/jest.md).
Milestone 8 simplifies shared bootstrap, render helpers, and cleanup.
Milestone 9 completes the broader public package and application-loading contract.
The current setup helper is diagnostic infrastructure, not the intended consumer
experience; ordinary integration tests should use familiar Jest patterns.

After installation, run `npm test --prefix fixtures/consumer` from the
repository root to run the simulator and ordinary Jest projects. The ordinary
project retains standard fake timers; the simulator rejects Jest fake timers and
uses explicit app-clock advancement. Infrastructure-heavy native-spec setup and
host recording are still present in dedicated contract tests until milestone 8.

## Application entries and evidence

- `app/app.tsx` is the full entry: providers, a session store, authentication,
  official native stack, FlatList catalog, and route-parameter detail screen.
  Its import currently fails on unsupported FlatList; the test preserves this
  blocker rather than replacing the list.
- `app/login.tsx` exports the same LoginScreen used by the full app and a
  standalone LoginApp entry with real navigation and safe-area providers.
  Mounting works, but normal button markup currently yields ambiguous matches.
- `app/session.tsx` owns a small external store, API client, and a Codegen-style
  native storage spec. Services accept a transport through ordinary application
  dependency injection; production defaults to fetch. Tests configure explicit
  transport and storage implementations in the testing layer only.
- `probes/` contains minimal loader reproductions, separate from app behavior.
  The extensionless import is intentionally outside strict NodeNext typechecking;
  its behavior is checked in a bootstrapped subprocess. PNG is a one-pixel fixture.

The service tests invoke the real API/store methods directly because UI submission
is blocked. They verify serialized requests, delayed completion, failure, storage
writes, and rendered subscriber updates. Storage is an in-memory implementation
of a named app-native spec, not AsyncStorage package compatibility or disk
persistence. The transport is controlled JS, not HTTP interception. Closing a
simulation discards its pending virtual transport timer; it does not prove network
abort or whole-process resource cleanup.

Blocker tests assert current failures and are named with inventory IDs. When
support is implemented, replace the relevant failure assertion with positive
behavioral evidence and update [the inventory](../../docs/consumer-compatibility.md).
Do not treat their green result as a working full application flow.
