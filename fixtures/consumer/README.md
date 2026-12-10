# External consumer fixture

This is a purpose-built application fixture with its own npm manifest, lockfile,
and strict TypeScript configuration. It is not an independently developed app.
Its application code imports React Native and React Navigation normally and has
no simulator imports or simulator-specific branches.

From the repository root, run:

```sh
npm run test:consumer
```

This packs the library into a private npm archive, copies this fixture and its
lockfile into a temporary directory outside the checkout, and installs the
archive there. npm updates the temporary lockfile for that archive; the checked-in
lockfiles are unchanged. Types, loading probes, and Jest projects run against the
installed package with no source-checkout dependency. The temporary directory is
removed afterward. No package is published or device build started. In RTK
environments, prefix commands with rtk. The root npm run check and CI run this too.

The fixture's checked-in file dependency remains useful for local iteration:
run `npm ci --prefix fixtures/consumer --ignore-scripts` to refresh that local copy.
Consumer Node tests preload react-native-sim-prototype/register and import its
public root API. Jest uses the public preset/runtime. No test setup uses simulator
src subpaths. See [the loading contract](../../docs/loading.md).

The navigation example uses only the simulator preset and renderNavigation();
it needs no app-specific setup. Login tests use jest.setup.ts for shared native
declarations and jest/render-app.tsx for static app imports and provider setup.
They render, await actions, and assert with Jest; cleanup is automatic.
react-native-sim.config.cjs configures the fixture's @app alias and PNG descriptors
for both Node and Jest. Tiny local packages under packages/ test conditional
exports and legacy string react-native entries without native implementations.

After installation, run `npm test --prefix fixtures/consumer` from the
repository root to run the simulator, ordinary Node, and RN preset Jest projects.
The ordinary and RN projects retain standard fake timers and their own setup; the
simulator rejects Jest fake timers and uses explicit app-clock advancement.
Simulator diagnostics, recording engines, and manual simulation-lifetime tests
live in the repository
[test/jest suite](../../test/jest/navigation.test.tsx), outside this consumer.
The consumer test/ directory only checks installation and loading; ordinary Jest
application tests live in jest/navigation.test.tsx and jest/login.test.tsx, each
using a small shared render helper.

## Application entries and evidence

- `app/navigation.tsx` is a small working profile form/preview flow using real
  React Navigation. `jest/navigation.test.tsx` calls the small
  `jest/render-navigation.tsx` helper, types a name, navigates forward/back, and
  asserts visible content and retained form state. It needs no services, native
  registrations, recording engine, manual scopes, or explicit cleanup. Headers,
  transitions, and gestures are disabled under the supported headless contract.
- `app/app.tsx` is the full entry: providers, a session store, authentication,
  official native stack, FlatList catalog, and route-parameter detail screen.
  The packaged Jest test submits the form, opens a catalog item, checks its
  route parameters through detail text, and navigates back.
- `app/login.tsx` exports the same LoginScreen used by the full app and a
  standalone LoginApp entry with real navigation and safe-area providers.
  Tests select the email field by test ID and submit using the existing button role
  and name. They observe loading, its disappearance, and success or failure.
- `app/session.tsx` owns a small external store, API client, and a Codegen-style
  native storage spec. Services accept a transport through ordinary application
  dependency injection; production defaults to fetch. Tests configure explicit
  transport and storage implementations in the testing layer only.
- `probes/` contains minimal loader reproductions, separate from app behavior.
  The extensionless import is intentionally outside strict NodeNext typechecking;
  its behavior is checked in a bootstrapped subprocess. PNG is a one-pixel fixture.

The root service contract tests invoke the real API/store methods to verify
serialized requests, delayed completion, failure, storage writes, and rendered
subscriber updates. Storage is an in-memory implementation
of a named app-native spec, not AsyncStorage package compatibility or disk
persistence. The transport is controlled JS, not HTTP interception. Closing a
simulation discards its pending virtual transport timer; it does not prove network
abort or whole-process resource cleanup.

Loading probes assert current failures and are named with inventory IDs. Query
and interaction blocker regressions belong to the simulator test suite. When
support is implemented, replace the relevant failure assertion with positive
behavioral evidence and update [the inventory](../../docs/consumer-compatibility.md).
Do not treat their green result as a working full application flow.
