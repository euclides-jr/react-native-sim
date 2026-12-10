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
The other three remain required application-behavior work.

| ID  | Status                                   | Regression                                                                                                             | Milestone   |
| --- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- |
| C01 | Resolved                                 | Public root, engine, register, types, and Jest exports load from a packed archive; ESM/CommonJS share the app's React. | 9           |
| C02 | Resolved for fixed iOS profile           | Conflicting .ios/.native/generic files resolve in documented order, with exact explicit extensions.                    | 9           |
| C03 | Open                                     | Full application import rejects unsupported FlatList; the standalone profile navigation example works.                 | 11          |
| C04 | Open                                     | The Email input's test ID cannot be queried through the existing label-only API.                                       | 10          |
| C05 | Open                                     | A button label matching its child text is ambiguous; preserve original markup for the action-query regression.         | 10, then 11 |
| C06 | Resolved for configured image extensions | Node ESM/CommonJS and Jest load descriptors, without decoding images.                                                  | 9           |

`test/loading.test.tsx` isolates loader failures in fresh bootstrapped subprocesses.
Query/interaction and service diagnostics live in the repository
`test/jest/navigation.test.tsx`, run from the root with `npm run test:jest`.
The installed consumer uses simple application tests and installation/loading
probes; it contains no recording engine or manual simulation scopes. C03 remains an explicit full-app import blocker; it must not be reported
as a list rendering or navigation pass.

## Consumer checks and simulator contracts

The standalone profile navigation example uses a small renderNavigation helper
and no app-specific setup. Consumer tests exercise route parameters, forward/back
navigation, retained form state, and absence of inactive screen content through
visible outcomes. This bounded example does not resolve full-app blockers C03/C05.

| Stage                        | Evidence                                                                                                                                                                                   | Boundary                                                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installation/bootstrap       | npm installs the packed artifact outside the checkout; smoke checks prove consumer/runtime share React and navigation resolution.                                                          | All consumer setup uses public exports. The private archive is not published.                                                                                         |
| Transformation               | Application TS/TSX imports and strict source/test checking succeed through tsx.                                                                                                            | No Flow, Babel-plugin, alias, or broad Metro compatibility claim.                                                                                                     |
| Evaluation                   | Consumer Jest tests statically import SessionStorage after shared configure; internal simulator diagnostics exercise explicit scopes.                                                      | Required native registration is explicit; no arbitrary native package mocks.                                                                                          |
| Mounting                     | LoginApp mounts through real NavigationContainer/native-stack and safe-area providers. Recording engine observes ScreenStack and Screen hosts.                                             | Headers, transitions, and gestures are explicitly disabled; native code does not execute.                                                                             |
| Service and async completion | A controlled 25 ms response runs the app API client and store; advancing 24 then 1 ms verifies the intermediate and completed states. Request method/body and storage values are asserted. | Service methods are invoked directly because C05 blocks UI submission. Fetch/network interception, login validation, and UI loading/error states are not established. |
| Error path                   | A failed response rejects through the API client and leaves a fresh session/store empty.                                                                                                   | No rendered login-error claim until the UI action can run.                                                                                                            |
| Teardown                     | Consumer Jest hooks close mounts automatically. Internal lifecycle contracts verify closed actions reject and pending virtual work is discarded.                                           | Not a general open-handle audit or HTTP abort guarantee.                                                                                                              |

## Deferred and excluded work

The following are planned requirements, not additional observed pilot failures:

- Milestone 7 is implemented for the documented Jest 30.5.2 profile, with
  preset/environment integration, mocks, transforms, and explicit timer ownership.
- Milestone 8 is implemented with shared native declarations, static app imports,
  configure/render, wrappers, per-render overrides, and verified automatic cleanup.
  A separate RN 0.80.2 preset project verifies existing setup/timer coexistence.
- Milestone 10: bounded async queries, absence/multiple-match APIs, role/state/value
  assertions, and diagnostics. Current consumer tests advance virtual time explicitly.
- Milestone 11: text submission/focus semantics and configurable platform profiles.
  The app declares onSubmitEditing, but current tests do not dispatch it.
- Milestone 12: restored sessions, request retry/cancellation, native events,
  linking, and third-party storage/connectivity package integration. The first
  inventory does not imply these packages have been tested.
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
The first milestone 10 query change should distinguish a button by role and name,
using C05 as its observable regression rather than changing the button markup.
Keep the full catalog import failure C03 until milestone 11 supplies real bounded
list support.
