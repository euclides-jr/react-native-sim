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

Run `npm run test:consumer` from the repository root. It refreshes the local
package copy, checks consumer types, and runs the Node inventory and Jest consumer projects. After installation,
individual tests can be run from `fixtures/consumer`:

```sh
node --import tsx --import react-native-sim-prototype/src/register.mjs --test test/installation.test.tsx
node --import tsx --import react-native-sim-prototype/src/register.mjs --test test/loading.test.tsx
```

Prefix shell commands with `rtk` in configured environments. Blocker tests assert
the observed unsupported behavior, so passing inventory tests do not mean that
the corresponding feature works. Convert each to a success regression when its
milestone implements the missing contract.

## Observed blockers

C01 is partially addressed by public Jest preset/runtime subpaths; general package
exports remain planned. All six blockers are required for the initial application profile. Classification
identifies where to implement them, without weakening current runtime contracts.

| ID  | Stage                     | Minimal reproduction and observed result                                                                                                                                                                                                    | Needed behavior                                                                                                                       | Milestone   |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| C01 | Resolution                | `loading.test.tsx`: importing mount from the package root fails with ERR_PACKAGE_PATH_NOT_EXPORTED. Public Jest subpaths now exist. The installation probe resolves installed source subpaths; Jest application tests use configure/render. | Public runtime/bootstrap/type exports and a supported consumer setup (minimum Jest entries in 7, simple setup in 8).                  | 7–9         |
| C02 | Resolution                | `probes/platform-entry.ts` imports `./platform`; subprocess output is generic despite the iOS fixture and a sibling platform.ios.ts.                                                                                                        | Explicit platform extension precedence with conflicting-candidate tests.                                                              | 9           |
| C03 | Module linking            | Importing the complete `app/app.tsx` fails because react-native has no FlatList export. LoginApp can mount separately.                                                                                                                      | Bounded list behavior enabling catalog and detail navigation without replacing application code.                                      | 11          |
| C04 | Querying                  | The mounted Email input has testID email-field, but visible("email-field") finds zero matches.                                                                                                                                              | A distinct test ID query contract; label matching must remain distinct.                                                               | 10          |
| C05 | Interaction target lookup | The normal Sign in Pressable has an explicit label and a Text child with the same text. press("Sign in") finds two matches; no request is sent.                                                                                             | Role/name or otherwise explicitly scoped action queries that distinguish the button from its text without hiding valid query matches. | 10, then 11 |
| C06 | Loading                   | Importing `probes/logo.png` fails with ERR_UNKNOWN_FILE_EXTENSION. The navigation-only icon rule does not cover application assets.                                                                                                         | Configured application asset descriptors with explicit decoding/rendering limits.                                                     | 9           |

`test/loading.test.tsx` isolates loader failures in fresh bootstrapped subprocesses.
Query/interaction and service diagnostics live in the repository
`test/jest/navigation.test.tsx`, run from the root with `npm run test:jest`.
The installed consumer uses simple application tests and installation/loading
probes; it contains no recording engine or manual simulation scopes. C03 blocks the full app before evaluation/mount; it must not be reported
as a list rendering or navigation pass.

## Consumer checks and simulator contracts

The standalone profile navigation example uses a small renderNavigation helper
and no app-specific setup. Consumer tests exercise route parameters, forward/back
navigation, retained form state, and absence of inactive screen content through
visible outcomes. This bounded example does not resolve full-app blockers C03/C05.

| Stage                        | Evidence                                                                                                                                                                                   | Boundary                                                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installation/bootstrap       | npm copies the local dependency; smoke checks prove consumer/runtime share React and navigation resolution.                                                                                | The installation probe resolves provisional subpaths; Jest uses public configure/render. No registry release.                                                         |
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
Complete public interface and platform/asset requirements C02/C06 in milestone 9.
The first milestone 10 query change should distinguish a button by role and name,
using C05 as its observable regression rather than changing the button markup.
Keep the full catalog import failure C03 until milestone 11 supplies real bounded
list support.
