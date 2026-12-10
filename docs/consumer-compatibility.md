# Consumer compatibility inventory

## Scope and provenance

Milestone 6 adds [a separate consumer fixture](../fixtures/consumer/README.md).
The fixture was authored for this project; it is not evidence that an existing
independent app runs unchanged. Selection of an independently developed second
pilot remains outstanding. Record its repository, revision, license, dependency
versions, and application changes here before claiming existing-app adoption.

The consumer uses its own checked-in npm lockfile. Direct versions are React
19.1.0, React Native 0.80.2, React Navigation native 7.5.3/native-stack 7.21.2,
safe-area-context 5.6.2, and screens 4.23.0. The installed simulator uses
test-renderer 1.1.0 with reconciler 0.32.x. The initial local run used Node
26.0.0; CI exercises the consumer on Node 22, 24, and 26 under the root engine
constraints. CI results, rather than a local run, establish those combinations.

## Reproduce

Run `npm run test:consumer` from the repository root. It packs the library, installs the archive in a temporary external consumer,
checks consumer types, and runs the loading probes and Jest projects. After installation,
individual tests can be run from `fixtures/consumer`:

```sh
node --import tsx --import react-native-sim-prototype/register --test test/installation.test.tsx
node --import tsx --import react-native-sim-prototype/register --test test/loading.test.tsx
```

Prefix shell commands with `rtk` in configured environments. Blocker tests assert
the observed unsupported behavior, so passing inventory tests do not mean that
the corresponding feature works. Convert each to a success regression when its
milestone implements the missing contract.

## Observed blockers

C01, C02, and C06 are resolved within the [loading contract](loading.md).
Milestone 10 resolves C04 and C05 for the standalone login fixture. Milestone
11 resolves C03 for the bounded catalog fixture.

| ID  | Status                                   | Regression                                                                                                             | Milestone |
| --- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------- |
| C01 | Resolved                                 | Public root, engine, register, types, and Jest exports load from a packed archive; ESM/CommonJS share the app's React. | 9         |
| C02 | Resolved for iOS and Android profiles    | Platform-specific, native, and generic files resolve in documented order, with exact explicit extensions.              | 9         |
| C03 | Resolved for the fixture                 | The packed app renders FlatList after login and navigates to detail and back.                                          | 11        |
| C04 | Resolved                                 | The Email input can be queried and edited by test ID.                                                                  | 10        |
| C05 | Resolved                                 | Role/name disambiguates the original button from its child text and dispatches sign-in.                                | 10        |
| C06 | Resolved for configured image extensions | Node ESM/CommonJS and Jest load descriptors, without decoding images.                                                  | 9         |

`test/loading.test.tsx` isolates loader failures in fresh bootstrapped subprocesses.
Query/interaction and service diagnostics live in the repository
`test/jest/navigation.test.tsx`, run from the root with `npm run test:jest`.
The installed consumer uses simple application tests and installation/loading
probes; it contains no recording engine or manual simulation scopes.

## Consumer checks and simulator contracts

The standalone profile navigation example uses a small renderNavigation helper
and no app-specific setup. Consumer tests exercise route parameters, forward/back
navigation, retained form state, and absence of inactive screen content through
visible outcomes. The full app also exercises form submission, catalog visibility,
route-parameter detail rendering, and back navigation.

| Stage                        | Evidence                                                                                                                                                                                   | Boundary                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Installation/bootstrap       | npm installs the packed artifact outside the checkout; smoke checks prove consumer/runtime share React and navigation resolution.                                                          | All consumer setup uses public exports. The private archive is not published.                                                  |
| Transformation               | Application TS/TSX imports and strict source/test checking succeed through tsx.                                                                                                            | No Flow, Babel-plugin, alias, or broad Metro compatibility claim.                                                              |
| Evaluation                   | Consumer Jest tests statically import SessionStorage after shared configure; internal simulator diagnostics exercise explicit scopes.                                                      | Required native registration is explicit; no arbitrary native package mocks.                                                   |
| Mounting                     | LoginApp mounts through real NavigationContainer/native-stack and safe-area providers. Recording engine observes ScreenStack and Screen hosts.                                             | Headers, transitions, and gestures are explicitly disabled; native code does not execute.                                      |
| Service and async completion | A controlled 25 ms response runs the app API client and store; advancing 24 then 1 ms verifies the intermediate and completed states. Request method/body and storage values are asserted. | Packaged consumer tests also submit through the login UI and assert loading and success. The transport is explicitly injected. |
| Error path                   | A failed response leaves a fresh session/store empty and shows the failure in the login UI.                                                                                                | Covered with a controlled failing response.                                                                                    |
| Teardown                     | Consumer Jest hooks close mounts automatically. Internal lifecycle contracts verify closed actions reject and pending virtual work is discarded.                                           | Not a general open-handle audit or HTTP abort guarantee.                                                                       |

## Session restoration, requests, and linking

The packaged Jest tests restore a session from the application's named
`SessionStorage` spec, reject malformed stored data, and retry a failed HTTP
response through the real application client. A successful response is written
once and unlocks the catalog. A saved session also opens an initial detail URL
and accepts runtime URLs through real React Navigation.

The default client passes the request signal to Fetch. The tests inject an
in-process transport and use Fetch `Response` objects to exercise status and
body parsing without contacting an HTTP service. Fixture timer responses use
virtual time. Native storage and transport promises use normal microtasks.
Cancelling or closing the app aborts a pending request and guards against
late responses, even when the injected transport ignores the signal. Once a
response enters storage persistence, the UI finishes that operation rather
than offering request cancellation. An already-started storage write may
complete on close, but it does not publish to the closed app. The in-memory
factory does not model device storage.

## Deferred and excluded work

The following are planned requirements, not additional observed pilot failures:

- Milestone 7 is implemented for the documented Jest 30.5.2 profile, with
  preset/environment integration, mocks, transforms, and explicit timer ownership.
- Milestone 8 is implemented with shared native declarations, static app imports,
  configure/render, wrappers, per-render overrides, and verified automatic cleanup.
  A separate RN 0.80.2 preset project verifies existing setup/timer coexistence.
- AppState, connectivity, keyboard events, and third-party storage packages
  remain outside the pilot's supported surface.
- Milestone 13: independent-app coverage, repeated worker/process isolation, and
  expanded dependency combinations. Ordinary application stores still require
  fresh instances; the ESM module cache is not reset by simulation context.
- Outside the headless contract: pixels, viewport visibility, native list
  virtualization fidelity, real gestures, native navigation transitions, and
  actual storage/native code execution.

## Next implementation choices

Milestones 7 and 8 implement Jest integration and shared setup/bootstrap; see
[the Jest contract](jest.md). Ordinary application tests use public configure/render
and a shared renderLogin helper. Native methods/constants evaluated during import
still require the documented deferred-import helper path; declaration lookup does
not supply import-time native state. Simulator infrastructure contracts live under test/jest at the repository root,
outside the consumer fixture. Its Node tests retain only installation/loading
probes, separate from ordinary application tests.
Public interface and loading requirements C01/C02/C06 are implemented in milestone 9.
Milestone 10 resolves C04 and C05 with selectors and bounded observation while
preserving the login markup. Milestone 11 resolves C03 and adds the platform
profiles and form interactions needed by the full fixture.
