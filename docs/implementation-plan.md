# React Native application integration testing implementation plan

## Objective and completion criteria

Enable existing React Native applications to test application flows in Node using
their normal screens, providers, state, navigation, and service code. Native
dependencies use explicit, bounded adapters. Jest integration and a simple setup
are required product capabilities. Teams must be able to add simulator integration
tests to an existing Jest project using familiar test, assertion, and application
wrapper patterns. Application business logic should not need simulator-specific
branches.

Feature completion means completion for a declared compatibility profile, not
support for every React Native package. The first supported profile must have:

- A supported Jest integration exercised from a separate consumer project.
- One shared bootstrap configuration and a small render helper, with automatic
  cleanup and no per-test loader or simulation-lifetime orchestration.
- An installable public interface exercised from a separate consumer project.
- Documented React, renderer, React Native, navigation, and Node version ranges.
- Practical queries, assertions, interactions, and bounded async waiting.
- Controlled service responses and scoped native module/event adapters.
- Representative application flows passing repeatedly in CI.
- Explicit failures and documentation for unsupported behavior.

Pixel rendering, native layout measurement, hit testing, native animations,
gesture arbitration, keyboard geometry, operating-system permissions, and native
code execution remain device-test responsibilities. Simulated events and props
must not be presented as evidence of those behaviors.

## Current baseline

The README milestones 1 through 5 establish CI, package interception, real React
Navigation integration, scoped native modules, virtual scheduling, and benchmark
evidence. The assessment on December 10, 2026 ran all 43 tests successfully.

The supported runtime is deliberately small: five basic hosts, label lookup,
direct press/text callbacks, a restricted native stack, and fixed platform
fixtures. The resolver contains package-specific mappings rather than a general
application loading contract. See [compatibility](compatibility.md).

The existing snapshot/batching experiment moves after application adoption work.
Keep its methodology and results in [the performance baseline](performance-baseline.md).

## Delivery order

| Milestone | Outcome                                                     | Depends on        |
| --------- | ----------------------------------------------------------- | ----------------- |
| 6         | External consumer and compatibility inventory               | Existing baseline |
| 7         | Jest integration                                            | 6                 |
| 8         | Simple setup and bootstrap                                  | 7                 |
| 9         | Supported application loading and public package interface  | 8                 |
| 10        | Queries, assertions, diagnostics, and async observation     | 9                 |
| 11        | Components and interactions required by pilot applications  | 9 and 10          |
| 12        | Services, native events, and complete application flows     | 9 through 11      |
| 13        | Isolation, compatibility matrix, and adoption documentation | 12                |
| 14        | Measured snapshot and batching optimization                 | 13                |

Milestones are ordered completion gates, not single large changes. Deliver each
capability as a small change with its own observable regression. Do not assign
calendar estimates until milestone 6 establishes the package and API inventory.

## Milestone 6 External consumer and compatibility inventory

Implementation status: the [consumer fixture](../fixtures/consumer/README.md),
installation/bootstrap smoke test, and [compatibility inventory](consumer-compatibility.md)
are implemented. The full entry and button submission remain executable blockers;
the service tests do not claim complete UI flows. Selection of an independently
developed second pilot remains outstanding before claiming existing-app adoption.

### Implementation

1. Create a separate consumer fixture with its own package manifest and TypeScript
   configuration. Begin with the existing supported dependency versions and the
   Node test runner for the initial inventory. This historical fixture establishes
   the baseline; milestone 7 adds the required Jest consumer path.
2. Exercise a normal application entry with providers, real navigation, a form,
   a list/detail flow, a state store, an API client, and persistent storage.
3. Keep application imports independent of simulator code. Put native factories
   and test setup in the consumer's testing layer.
4. Inventory failures by stage: resolution, transformation, evaluation, mounting,
   querying, interaction, async completion, and teardown. Record package versions,
   required behavior, and the smallest reproduction for each blocker.
5. Add a second pilot from an independently developed application when available.
   Record its provenance and required changes; distinguish generated fixtures
   from evidence of existing-app adoption.

### Completion gate

A checked-in compatibility inventory drives the remaining work. Every blocker
has a reproduction and is classified as required for the initial profile,
explicitly deferred, or outside the headless contract. An existing independently
developed app must be selected before claiming general application adoption.

## Milestone 7 Jest integration

Implementation status: the installed consumer runs Jest 30.5.2 through public
preset/runtime entries, with a separate ordinary Jest project. Resolver,
transformation, navigation, mocks, timer ownership, automatic teardown, and
module-reload rejection have executable coverage. See [the Jest contract](jest.md)
for the supported CommonJS execution profile and RNTL interoperability findings.
Shared app bootstrap and helper simplification are implemented in milestone 8.

### Implementation

1. Add Jest to the consumer through npm and the checked-in lockfile. Inspect its
   installed resolver, transformer, environment, and module-isolation APIs before
   choosing an integration. Declare and test the initial supported Jest version.
2. Provide an opt-in Jest preset/environment and the minimum public package entry
   points needed to load it from the installed consumer. Move these prerequisites
   forward from milestone 9; do not require consumers to import simulator source
   files or launch Jest through a custom Node preload command.
3. Install simulator resolution and scheduling before application evaluation in
   Jest's module system. Do not assume Node registerHooks governs Jest imports.
   Verify TS/TSX transformation, the declared ESM/CommonJS surface, one compatible
   React installation, and the actual native-stack JS view selected.
4. Exercise Jest test/expect, jest.fn, jest.mock, and test hooks. Verify adapter
   selection and application service mocks coexist without mocking real
   navigation. Allow ordinary Jest tests to run alongside simulator tests through
   explicit configuration without changing their runtime globally.
5. Define timer ownership between Jest and the simulator. Test real-timer mode
   and the documented fake-timer mode or fail incompatible combinations clearly;
   never leave two competing queues advancing the same application timers.
6. Run installed-consumer smoke, mounting, service, and blocker scenarios in Jest.
   Retain useful Node engine/runtime contracts and loader subprocess tests;
   consumers must not need to migrate their existing suite to node:test.
7. Investigate integration with installed React Native Testing Library versions
   and renderer requirements. Record which actual RNTL APIs can be reused and
   which need a simulator-facing API. Familiar naming alone is not compatibility;
   do not introduce a second mount or renderer to satisfy a matcher.

### Completion gate

The installed consumer runs simulator tests using its normal Jest command and
standard Jest assertions/mocks, with the documented preset/environment. Its
existing ordinary Jest tests still pass. CI verifies worker/test-file isolation,
failed-test teardown, module-mocking behavior, timer ownership, and navigation
implementation selection. Jest support is required even if direct RNTL renderer
interoperability needs a separately documented adapter.

## Milestone 8 Simple setup and bootstrap

Implementation status: configure/render, provider wrappers, per-render adapter
overrides, lazy static native-spec handles, and shared consumer setup are
implemented. Ordinary consumer tests use renderLogin with static application
imports and automatic cleanup. Infrastructure diagnostics live in the repository test/jest suite, outside the
consumer fixture; its Node tests retain only installation/loading probes.
The installed consumer also runs the actual RN 0.80.2 Jest preset in a separate
project, preserving its setup and timer behavior. Import-time native method calls
and constants still require the documented deferred-import helper path.

### Implementation

1. Replace the original consumer.test.tsx's infrastructure-heavy setup with one shared Jest
   configuration and one application test utility. Keep factories, transport
   fixtures, and provider defaults in that utility; keep engine recording and
   package-resolution diagnostics in dedicated contract tests.
2. Provide a small public render/mount interface with optional provider wrappers
   and native adapter overrides. Ordinary tests should render their application,
   await an action, and assert an outcome using Jest expect. Expose lower-level
   controls for specialized tests without making them required boilerplate.
3. Handle import-time native specs through shared bootstrap/lifecycle setup.
   Prove the supported ordinary static application import path. If some specs
   need deferred evaluation, contain that work in the shared application helper
   rather than requiring every test to call simulator.run and dynamically import
   the app. Preserve explicit missing-module errors and fresh module instances.
4. Register automatic per-test cleanup through Jest lifecycle hooks. Close mounts,
   timers, subscriptions, and native instances after passing, failing, and
   partially initialized tests. Keep explicit close available for lifecycle tests;
   regular consumer tests should not need try/finally around every render.
5. Centralize async act ownership and expose intentional clock advancement through
   the returned test interface. Document the minimal default workflow and how
   application adapters differ from real native implementations.
6. Test the smallest working configuration alongside an existing RN Jest setup.
   Explain required preset composition, transform, or setup-file changes using
   a concrete before/after example; avoid requiring a wholesale configuration
   replacement or a custom runner.

### Completion gate

The consumer's ordinary tests use public imports, a shared app render helper,
awaited actions, and Jest assertions. They contain no runtime source paths,
createRoot/act management, recording engines, per-test dynamic import choreography,
manual simulation scopes, or mandatory cleanup blocks. A fresh consumer can use
one documented preset/environment configuration plus app-specific provider/adapter
setup. Specialized isolation and loader probes remain separate. Existing C03/C05
blockers stay explicit until their behavior is implemented in later milestones;
setup simplification must not hide them or claim completed UI flows.

## Milestone 9 Application loading and public interface

Implementation status: public Node/engine/bootstrap/type exports, a shared iOS
resolver for Node and Jest, explicit alias/asset configuration, and packed-archive
consumer validation are implemented. C01/C02/C06 have positive regressions.
See [the loading contract](loading.md) for precise resolution and transformation
boundaries. React and application-native packages are peers rather than bundled
application dependencies.

### Implementation

1. Complete the public package interface introduced for Jest and simple setup:
   runtime, bootstrap registration, public types, and adapter configuration. Retain
   direct relative imports inside the library.
2. Produce an installable local package artifact and test it from the consumer.
   Separate application dependencies from library dependencies and peer
   requirements; ensure the consumer uses one compatible React installation.
   Public registry publication is a separate release decision.
3. Specify platform resolution precedence and support the platform extensions,
   package export conditions, and entry fields required by the inventory.
   Test conflicting candidates so selection is unambiguous.
4. Add configured asset and application-alias handling. Define supported
   TypeScript, JSX, and dependency transformation paths. Add Flow/Babel handling
   only where the inventory requires it, without introducing browser globals.
5. Keep adapter interception explicit. Unsupported deep imports must continue to
   fail unless an individually tested compatibility rule is added.
6. Report failures with the importer, requested module, selected platform, and
   relevant adapter/configuration guidance.

### Completion gate

The consumer installs the local artifact and loads its app through public exports
without source-path imports or node_modules edits. Resolver subprocess tests
verify the declared ESM/CommonJS surface, asset handling, platform selection,
transformation, and useful unsupported-import failures. Existing navigation
selection contracts still prove the official native JS view is loaded.

## Milestone 10 Queries and async observation

### Implementation

1. Extend the serializable engine query model with the metadata needed for text,
   test ID, role/name, accessibility state, and input value queries. Keep React,
   native modules, and bootstrap effects outside the engine.
2. Define exact/partial matching, duplicate handling, text nesting, query scope,
   and hidden-subtree behavior. Provide single, optional, and multiple-result
   forms rather than requiring exceptions for absence assertions.
3. Provide assertions for presence, absence, enabled state, value, and supported
   accessibility state. Include a bounded tree excerpt and matching candidates
   when queries fail.
4. Add bounded waitFor/findBy controls. Specify timeout budgets, retry triggers,
   microtask flushing, and error propagation. Virtual time advances only through
   an explicit option or existing clock controls; assertion retries must not
   silently drain recurring timers or wait forever on host I/O.
5. Preserve snapshot/query isolation. Snapshot IDs remain local and must not
   become reusable interaction handles without a separate identity contract.

### Completion gate

Consumer tests can assert loading, success, failure, disappearance, duplicate
matches, disabled controls, and values. Tests cover late promise completion,
virtual timers, timeout diagnostics, rejected async work, and hidden descendants.
Runtime APIs continue to own act boundaries and emit no suppressed act warnings.

## Milestone 11 Components and interaction semantics

### Implementation

1. Implement the inventory's smallest useful component set. Likely candidates
   include ScrollView, FlatList/SectionList, common touchables, Button, Switch,
   ActivityIndicator, and Modal. Confirm this list against pilot failures.
2. For each component, specify rendered hosts, state, events, supported props,
   and unsupported operations. Lists require an explicit rendering and
   virtualization policy; mounted content must not imply viewport visibility.
3. Extend interactions with focus/blur, clear, submit, press lifecycle, toggle,
   and synthetic scroll events where required. Inspect installed upstream
   payloads and ordering before defining the behavior.
4. Preserve disabled/read-only rejection. Define controlled versus uncontrolled
   input behavior and host-lifetime state. Implement native refs only as bounded,
   documented methods required by the pilot apps.
5. Add configurable iOS/Android profiles for Platform, dimensions, and related
   fixtures. Treat platform selection as a loader/process concern where needed;
   do not promise per-mount platform switching for cached application imports.

### Completion gate

The consumer's form and list/detail flows run through public package imports.
Regression tests cover observable event ordering, state retention, hidden and
disabled interaction rejection, and teardown. Unsupported layout, gesture, and
native rendering requests continue to fail clearly.

## Milestone 12 Services and native events

### Implementation

1. Run the application's real API client, state store, and cache against
   controlled service responses. Choose in-process transport injection or a
   local test server based on the client; do not replace application logic with
   successful stubs.
2. Cover response errors, cancellation, delayed completion, retry, and unmount
   during a request. Document which work uses virtual time and which uses real
   host I/O with bounded deadlines. Verify the required Fetch/Abort behavior.
3. Add a scoped native event mechanism with subscription removal, payload
   contracts, error propagation, and cleanup. Resolve events to the active
   simulation rather than process-global listener sets.
4. Implement native adapters required by the inventory, starting with storage,
   initial/runtime URL delivery, AppState, connectivity, or keyboard events as
   applicable. Inspect actual package entry points: registering a native factory
   alone does not establish that the consuming package loads or works.
5. Keep navigation real. Add linking, nested navigators, tabs, or logical modal
   flows only as pilot requirements justify them, with explicit boundaries for
   headers, transitions, gestures, and presentation.

### Completion gate

Public consumer tests exercise login success/failure, session restoration,
list/detail navigation, form validation, and request retry. Add linking and
lifecycle scenarios where included in the supported profile. Assert user-visible
outcomes and meaningful service effects. Verify listener, request, timer, and
module cleanup after success and failure.

## Milestone 13 Isolation and compatibility guarantees

### Implementation

1. Define isolation levels: per-simulation native/timer state, application-owned
   stores requiring reset, and worker/process isolation for module-level state.
   Do not claim that async context resets the ESM module cache.
2. Test sequential repeated runs, failed imports/mounts, close during pending
   work, cached native handles, and forgotten subscriptions. Keep React act
   operations sequential within a worker unless concurrency is explicitly proven.
3. Run consumer suites in isolated workers/processes and verify that failures
   cannot contaminate later tests. Check for open handles and late errors.
4. Establish a bounded CI dependency matrix covering React, reconciler/renderer,
   React Native, navigation, and adapters together. Keep Node 22/24/26 coverage
   under the project's supported engine constraints.
5. Document installation, first test, adapters, async controls, cleanup, supported
   versions, troubleshooting, and which behaviors require device tests.
6. Run a small matching set of application flows on a native target when
   available to identify differences in the simulated event contracts. Record
   discrepancies; a headless pass alone does not establish native parity.

### Completion gate

The declared compatibility matrix and both pilot suites pass in CI. A new
consumer can follow the setup guide without editing application business logic.
The compatibility contract lists supported behaviors, adapter fixtures, and
remaining restrictions accurately. Existing-app adoption requires the independent
pilot from milestone 6, not only the repository's own fixture.

## Milestone 14 Snapshot and batching optimization

### Implementation

1. Profile representative consumer flows alongside the existing synthetic suite.
2. Prototype fewer full-tree copies or a JS snapshot/batching protocol. Preserve
   fresh queries, hidden-screen behavior, async updates, and input/result isolation.
3. Introduce stable internal identities only if the measured protocol requires
   them; keep the public identity contract explicit.
4. Compare independent end-to-end runs, memory behavior, and large-tree latency.
   Evaluate napi-rs only if remaining costs justify serialization and boundary
   crossings.

### Completion gate

Correctness contracts remain unchanged or have an explicitly reviewed migration.
Recorded application and synthetic measurements justify adopting or rejecting
the prototype. Avoid machine-specific CI timing thresholds until measurements
support a stable budget.

## Validation for every milestone

- Add observable regressions at the lowest useful layer and consumer integration
  evidence for newly supported public packages.
- Use bootstrapped subprocesses for Node import/bootstrap contracts, Jest workers
  for Jest resolver/setup contracts, and mounted tests for runtime behavior.
  Preserve bootstrap order within each supported execution path.
- Inspect the installed dependency source and lockfile before implementing
  upstream behavior. Do not hand-edit dependencies or generated lockfiles.
- Await actions. Low-level runtime tests close mounts in finally blocks; Jest
  consumer tests use the verified automatic cleanup from milestone 8. Test
  intermediate async state before explicitly advancing virtual timers.
- Run focused checks, then npm run check for implementation changes. Use the
  configured RTK prefix. Update docs/compatibility.md with each support change.
- Keep unrelated tooling migrations, device builds, and publication machinery
  outside individual implementation changes.

## Next implementation slice

Start milestone 10 with role/name action queries and use C05 as the observable
regression, preserving the original button markup. Add test ID queries for C04,
bounded async observation, and diagnostics while keeping the simple Jest setup.
