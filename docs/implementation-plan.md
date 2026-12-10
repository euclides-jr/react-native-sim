# React Native application integration testing implementation plan

## Objective and completion criteria

Enable existing React Native applications to test application flows in Node using
their normal screens, providers, state, navigation, and service code. Native
dependencies use explicit, bounded adapters. Application business logic should
not need simulator-specific branches.

Feature completion means completion for a declared compatibility profile, not
support for every React Native package. The first supported profile must have:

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

| Milestone | Outcome                                                     | Depends on                    |
| --------- | ----------------------------------------------------------- | ----------------------------- |
| 6         | External consumer and compatibility inventory               | Existing baseline             |
| 7         | Supported application loading and public package interface  | 6                             |
| 8         | Queries, assertions, diagnostics, and async observation     | 6; consumer validation uses 7 |
| 9         | Components and interactions required by pilot applications  | 7 and 8                       |
| 10        | Services, native events, and complete application flows     | 7 through 9                   |
| 11        | Isolation, compatibility matrix, and adoption documentation | 10                            |
| 12        | Measured snapshot and batching optimization                 | 11                            |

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
   Node test runner; do not make test-runner migration a prerequisite.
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

## Milestone 7 Application loading and public interface

### Implementation

1. Define package exports for the runtime, bootstrap registration, public types,
   and adapter configuration. Retain direct relative imports inside the library.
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

## Milestone 8 Queries and async observation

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

## Milestone 9 Components and interaction semantics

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

## Milestone 10 Services and native events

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

## Milestone 11 Isolation and compatibility guarantees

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

## Milestone 12 Snapshot and batching optimization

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
- Use bootstrapped subprocesses for import/bootstrap contracts and mounted tests
  for runtime behavior. Preserve the documented bootstrap order.
- Inspect the installed dependency source and lockfile before implementing
  upstream behavior. Do not hand-edit dependencies or generated lockfiles.
- Await actions and close mounts in finally blocks. Test intermediate async state
  before explicitly advancing virtual timers.
- Run focused checks, then npm run check for implementation changes. Use the
  configured RTK prefix. Update docs/compatibility.md with each support change.
- Keep unrelated tooling migrations, device builds, and publication machinery
  outside individual implementation changes.

## First implementation slice

Start milestone 6 with the external consumer fixture, an installation/bootstrap
smoke test, and the compatibility inventory. Keep unsupported scenarios as
explicitly tracked blockers rather than weakening runtime failures to make the
fixture pass. Use the inventory to choose the first milestone 7 loader change
and milestone 8 query extension.
