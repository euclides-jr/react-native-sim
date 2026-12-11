# React Native Sim — Headless Platform Runtime Development Plan

## Vision

Evolve `react-native-sim` into a headless, stateful mobile platform environment for fast React Native application integration testing.

The project should provide a role analogous to jsdom in browser testing, allowing developers to execute realistic application flows without launching an iOS simulator, Android emulator, or physical device.

The simulator should complement React Native Testing Library (RNTL), not replace it.

### Core objectives

- Run existing React Native applications with minimal test-specific configuration.
- Preserve real application code, business logic, providers, and navigation.
- Reduce the need for application-specific native module mocks.
- Provide deterministic, stateful platform behaviour.
- Support reusable native library adapters.
- Enable realistic cross-screen application integration tests.
- Provide fast execution suitable for local development and CI.
- Explicitly distinguish simulated behaviour from actual native behaviour.

## Architectural principles

### Responsibility boundaries

| Responsibility               | Owner                          |
| ---------------------------- | ------------------------------ |
| Test execution               | Jest                           |
| React reconciliation         | test-renderer                  |
| Rendering and unmounting     | RNTL                           |
| Queries and assertions       | RNTL                           |
| User interactions            | RNTL                           |
| Navigation state             | React Navigation               |
| Network request interception | MSW or equivalent              |
| Native module behaviour      | React Native Sim               |
| Device state                 | React Native Sim               |
| Native platform events       | React Native Sim               |
| Native view state            | React Native Sim               |
| Platform scheduling          | React Native Sim               |
| Layout and measurement       | React Native Sim, future       |
| Actual native execution      | Physical devices and emulators |

### Development rules

- Read `AGENTS.md` and the existing project documentation before making changes.
- Inspect upstream dependency implementations before making assumptions.
- Preserve the RNTL-based architecture introduced on `main`.
- Do not introduce a custom React renderer.
- Do not duplicate RNTL queries, assertions, or interaction APIs.
- Do not implement custom navigation.
- Prefer real React Native JavaScript implementations over replacements.
- Intercept native boundaries at the lowest practical level.
- Prefer public APIs and stable extension points.
- Implement stateful behaviour rather than static successful responses.
- Unsupported operations must fail explicitly.
- Keep platform differences visible and documented.
- Avoid modifying application source code to accommodate the simulator.
- Avoid patching `node_modules`.
- Use TypeScript unless measurements justify another language.
- Preserve deterministic execution and test isolation.
- Update compatibility documentation alongside implementation.
- Validate each milestone before proceeding to the next.

## Target architecture

```text
Application
Third-party React Native libraries
Expo modules
React Navigation
             |
             v
React Native JavaScript implementation
             |
     +-------+--------+
     |                |
     v                v
RNTL             Native bindings
test-renderer         |
     |                v
     |           Platform adapters
     |                |
     +-------+--------+
             |
             v
       Virtual Device
             |
     +-------+-------------------+
     |                           |
     v                           v
Platform services          Native view runtime
Native module registry     View state
Device configuration       Native commands
Event dispatcher           Measurement
Virtual clock              Layout
Storage                    Scrolling
Permissions                Focus
Connectivity               Gesture state
```

The virtual device is the central source of truth for simulated platform state.

Native modules and platform adapters expose that state through APIs expected by React Native applications.

The native view runtime is a future extension and must not introduce a second React renderer.

---

## Milestone index

Milestone 0 is the completed baseline. Milestones 1–15 cover implementation
and validation through release readiness.

| Milestone | Scope                                                       | Status   |
| --------- | ----------------------------------------------------------- | -------- |
| 0         | [Establish the baseline](#milestone-0)                      | Complete |
| 1         | [Consistent native binding resolution](#milestone-1)        | Complete |
| 2         | [Virtual Device Foundation](#milestone-2)                   | Started  |
| 3         | [Core React Native platform services](#milestone-3)         | Planned  |
| 4         | [Clock and scheduling](#milestone-4)                        | Planned  |
| 5         | [Native adapter framework](#milestone-5)                    | Planned  |
| 6         | [Essential stateful adapters](#milestone-6)                 | Planned  |
| 7         | [Application and device lifecycle separation](#milestone-7) | Planned  |
| 8         | [Developer experience and packaging](#milestone-8)          | Planned  |
| 9         | [Native view runtime investigation](#milestone-9)           | Planned  |
| 10        | [Stateful native views](#milestone-10)                      | Planned  |
| 11        | [Headless layout experiment](#milestone-11)                 | Planned  |
| 12        | [Gestures and animations investigation](#milestone-12)      | Planned  |
| 13        | [Behavioural conformance testing](#milestone-13)            | Planned  |
| 14        | [Real application pilot](#milestone-14)                     | Planned  |
| 15        | [Performance and release readiness](#milestone-15)          | Planned  |

<a name="milestone-0"></a>

## Milestone 0 — Establish the baseline

**Status:** Complete. See [architecture](architecture.md),
[current capabilities](current-capabilities.md), the
[consumer inventory](consumer-compatibility.md), and the
[validation and performance baseline](validation-baseline.md).

### Objective

Understand the rewritten repository and establish reliable regression coverage before introducing new functionality.

### Tasks

- [x] Inspect the current `main` branch.
- [x] Review the RNTL integration and public package entry points.
- [x] Review the simulation scope and async context implementation.
- [x] Review native module registration and cached handles.
- [x] Review the platform facade and Jest resolver.
- [x] Review timer ownership and scheduling.
- [x] Review the packed external consumer.
- [x] Identify dependencies on the legacy standalone runtime.
- [x] Run all existing validation commands.
- [x] Record existing test counts and failures.
- [x] Establish a performance baseline for the rewritten RNTL architecture.
- [x] Identify outdated documentation inherited from the standalone implementation.

### Validation

```sh
npm ci
npm run check
npm run test:rntl
npm run test:consumer
```

Use the repository's supported Node versions.

### Deliverables

- `docs/architecture.md`
- `docs/current-capabilities.md`
- Updated compatibility inventory.
- Recorded validation results.
- Initial performance baseline.

### Completion criteria

The current architecture is understood, existing behaviour is documented, and all pre-existing failures are identified.

---

<a name="milestone-1"></a>

## Milestone 1 — Consistent native binding resolution

**Status:** Implemented for the tested Jest profile. See [module resolution](loading.md)
for supported paths, preset behavior, and the installed consumer contract. The
virtual device can supply factories and scope state through this binding layer
without changing React Native's component or RNTL integration.

### Objective

Ensure application code and third-party dependencies observe the same simulated platform.

### Background

The current resolver redirects selected React Native imports based on application directories and specific React Navigation package paths.

This can result in application code and dependencies receiving different implementations of the same platform API.

A jsdom-like runtime requires consistent environment semantics regardless of import origin.

### Tasks

- [x] Investigate React Native's internal native module resolution.
- [x] Investigate `NativeModules` implementation.
- [x] Investigate `TurboModuleRegistry` implementation.
- [x] Investigate Codegen-generated native module specifications.
- [x] Investigate native event emitter implementations.
- [x] Investigate the React Native Jest preset's existing mocks.
- [x] Identify which APIs can retain their real JavaScript implementations.
- [x] Evaluate interception at internal native binding boundaries.
- [x] Evaluate interception through Jest module resolution.
- [x] Evaluate explicit platform facade interception as a fallback.
- [x] Document compatibility risks for each approach.
- [x] Select the narrowest reliable interception strategy.

### Required test scenarios

Verify native binding resolution from:

- Application source code.
- Nested application packages.
- Third-party dependencies.
- React Navigation.
- Codegen-style native specifications.
- Modules loaded before simulation creation.
- Modules loaded during simulation.
- Cached native module handles.
- React Native internal imports where supported.

### Important constraints

Do not replace the entire React Native JavaScript implementation unless a narrower approach is demonstrably insufficient.

Do not attempt to simulate JSI or Fabric in this milestone.

### Completion criteria

- Application code and supported dependencies resolve the same native module instances within a simulation.
- Native module state remains isolated between simulations.
- RNTL continues to use its normal rendering and interaction lifecycle.
- Unsupported binding paths are documented.
- Import-origin-specific workarounds are minimized.

---

<a name="milestone-2"></a>

## Milestone 2 — Virtual Device Foundation

### Objective

Introduce a central virtual device abstraction that owns simulated platform state and resources.

### Proposed state model

```ts
interface DeviceState {
  platform: PlatformState;
  application: ApplicationState;
  display: DisplayState;
  appearance: AppearanceState;
  accessibility: AccessibilityState;
  keyboard: KeyboardState;
  connectivity: ConnectivityState;
  permissions: PermissionState;
}
```

The exact interfaces should be derived from supported React Native APIs and platform contracts.

### Responsibilities

The virtual device should own:

- Device configuration.
- Platform service instances.
- Native module registry.
- Event subscriptions.
- Virtual scheduling.
- Platform state transitions.
- Adapter lifecycle.
- Resource disposal.

### Foundation implemented

Each simulation owns a typed virtual device with its own scheduler, native
module registry, hardware back subscriptions, and inbound URL service.
`withSimulation()` exposes those operations under `device` and preserves the
existing top-level controls. Initial URL and native module factories still
come from simulation options.

The virtual clock orders timers by deadline, breaking ties by queue insertion
order. Each recurring interval occurrence gets a new queue position. Hardware
back checks subscriptions in reverse registration order and stops when handled.
Inbound URLs notify a snapshot of subscriptions in registration order. RNTL
flushes React updates for each operation and completes cleanup before device
disposal. See the [compatibility contract](compatibility.md#virtual-device)
for supported operations.

Application lifecycle and display state are proposed in Milestone 3. The
example below shows how those services could extend the device.

### Proposed developer experience

```tsx
await withSimulation(
  {
    device: {
      platform: "ios",
      dimensions: {
        width: 390,
        height: 844,
      },
      appearance: "light",
    },
  },
  async ({ device }) => {
    await render(<App />);

    await device.app.background();
    await device.app.foreground();
  },
);
```

This API is illustrative and should be refined during implementation.

### Completion criteria

- Every simulation owns an independent virtual device.
- Platform services share a consistent state model.
- Device operations are deterministic.
- Closing a simulation disposes its resources.
- No separate React rendering runtime is required.

---

<a name="milestone-3"></a>

## Milestone 3 — Core React Native platform services

### Objective

Implement stateful simulation for commonly used React Native platform APIs.

### 3.1 Application lifecycle

Support relevant behaviour of:

- `AppState.currentState`
- `AppState.addEventListener`
- Foreground transitions.
- Background transitions.
- Inactive transitions.
- Platform-specific lifecycle events.

Proposed controls:

```ts
await device.app.background();
await device.app.foreground();
await device.app.setInactive();
```

Document differences between iOS and Android.

### 3.2 Display and device configuration

Support relevant behaviour of:

- `Dimensions.get()`
- `Dimensions.addEventListener()`
- `useWindowDimensions()`
- `PixelRatio`
- Window dimensions.
- Screen dimensions.
- Font scaling.
- Device orientation.

Proposed controls:

```ts
await device.display.resize({
  width: 844,
  height: 390,
});

await device.display.rotate("landscape");
```

### 3.3 Appearance

Support:

- `Appearance.getColorScheme()`
- `Appearance.addChangeListener()`
- `useColorScheme()`
- Light and dark appearance transitions.

```ts
await device.appearance.set("dark");
```

### 3.4 Keyboard

Support:

- Keyboard visibility.
- Keyboard dimensions.
- Keyboard event subscriptions.
- Keyboard dismissal.
- Platform-specific show and hide events.

```ts
await device.keyboard.show({
  height: 300,
});

await device.keyboard.hide();
```

Automatic keyboard activation from native view focus is deferred until native view simulation is implemented.

### 3.5 Accessibility

Investigate and support applicable behaviour of:

- Screen reader state.
- Reduced motion.
- Accessibility state change events.
- Relevant accessibility settings.

### 3.6 Platform selection

Support consistent platform profiles for:

- iOS.
- Android.
- OS version.
- Platform constants.
- Platform-specific file resolution.

Prefer separate Jest projects or environments where platform-specific module resolution requires process-level configuration.

Do not claim that changing `Platform.OS` dynamically reproduces platform-specific module loading.

### 3.7 Safe area

Support:

- Initial safe-area metrics.
- Runtime metric changes.
- Orientation-dependent insets.
- Provider updates.

Coordinate safe-area changes with display changes.

### 3.8 Linking and hardware back

Preserve existing functionality and integrate it into the device model.

Extend only where supported by actual application requirements.

### Completion criteria

- Each service has a documented behaviour contract.
- Services emit observable events.
- React hooks update through real React state changes.
- Device operations flush React updates appropriately.
- Event subscriptions are isolated and cleaned up.
- Cross-service state changes remain consistent.
- Tests use RNTL to assert application behaviour.

---

<a name="milestone-4"></a>

## Milestone 4 — Clock and scheduling

### Objective

Provide predictable application time without conflicting with Jest, React, or RNTL.

### Tasks

- [ ] Review the existing scoped scheduler.
- [ ] Define ownership of application timers.
- [ ] Define ownership of platform event scheduling.
- [ ] Define ownership of RNTL internal timers.
- [ ] Investigate compatibility with Jest fake timers.
- [ ] Evaluate whether the existing global timer interception remains necessary.
- [ ] Introduce a consistent virtual wall-clock model.
- [ ] Investigate `Date.now()` and `performance.now()` semantics.
- [ ] Define animation frame timing.
- [ ] Define microtask and asynchronous callback boundaries.
- [ ] Define cancellation behaviour.
- [ ] Define pending operation disposal.
- [ ] Document unsupported timing semantics.

### Proposed controls

```ts
await device.clock.advanceBy(60_000);

await device.clock.setTime(new Date("2026-01-01T10:00:00Z"));
```

### Required scenarios

- Debounced input.
- Delayed native responses.
- Session expiration.
- Retry logic.
- Request cancellation.
- Interval scheduling.
- Animation frame callbacks.
- Application background and foreground transitions.
- RNTL user interactions.
- RNTL async queries.
- Pending work during cleanup.

### Constraints

- Avoid real sleeps in application tests.
- Do not suppress React act warnings.
- Do not allow competing clocks to advance the same timer queue.
- Do not claim to simulate the entire JavaScript event loop.
- Preserve real host I/O behaviour unless explicitly intercepted.

### Completion criteria

One clearly documented timer ownership model supports deterministic application flows without deadlocks or unexplained real-time delays.

---

<a name="milestone-5"></a>

## Milestone 5 — Native adapter framework

### Objective

Allow reusable native library simulations to be developed independently of the simulator core.

### Design requirements

Adapters should be able to:

- Register native modules.
- Access virtual device state.
- Register platform services.
- Subscribe to device events.
- Emit native events.
- Schedule asynchronous operations.
- Maintain adapter-specific state.
- Release resources during disposal.
- Declare supported library versions.
- Declare supported platforms.
- Report unsupported functionality.

### Proposed interface

```ts
interface PlatformAdapter {
  name: string;

  install(context: AdapterContext): void;

  dispose?(): void | Promise<void>;
}
```

The final interface should be based on actual adapter implementation requirements.

### Proposed configuration

```ts
configureSimulation({
  adapters: [asyncStorage(), netInfo(), permissions()],
});
```

### Tasks

- [ ] Define the adapter lifecycle.
- [ ] Define native module registration contracts.
- [ ] Define adapter configuration.
- [ ] Define dependency ordering.
- [ ] Define duplicate registration behaviour.
- [ ] Define adapter compatibility metadata.
- [ ] Define adapter disposal behaviour.
- [ ] Define extension points for community adapters.
- [ ] Create adapter development documentation.
- [ ] Create reusable adapter contract tests.

### Completion criteria

A third-party developer can implement an adapter without modifying simulator internals.

---

<a name="milestone-6"></a>

## Milestone 6 — Essential stateful adapters

### Objective

Demonstrate the value of the adapter framework through common React Native libraries.

Prioritize libraries based on actual application usage and integration testing needs.

### Priority 1

### AsyncStorage

- Get and set values.
- Remove values.
- Batch operations.
- Clear storage.
- Configurable initial state.
- Persistence across application remounts within the same device.
- Configurable failures.
- Isolation between devices.

### NetInfo

- Online and offline states.
- Connection type.
- Reachability state.
- Subscription events.
- Consistency with virtual device connectivity.

### Permissions

- Granted.
- Denied.
- Blocked.
- Unavailable.
- Limited, where supported.
- Configurable permission request outcomes.
- Platform-specific permission semantics.

### Secure storage

Select an appropriate initial library, such as Expo SecureStore or React Native Keychain.

Support:

- Stored credentials.
- Missing credentials.
- Configurable access failures.
- Relevant authentication requirements.

### Priority 2

- Firebase Messaging.
- Notifee.
- Expo Notifications.
- MMKV.
- Expo Local Authentication.
- Clipboard.
- Expo Location.
- Expo Image Picker.
- Expo FileSystem.

Do not implement every adapter at once. Select the next adapter based on real pilot application requirements.

### Important distinction

Adapters must model supported observable behaviour, not merely return successful values.

For example, connectivity changes should notify subscribers, and permission requests should update the shared permission state according to the supported contract.

Network state simulation does not automatically make HTTP requests fail. Provide an explicit integration with MSW or another network interception mechanism when that behaviour is required.

### Completion criteria

At least three independently useful adapters demonstrate:

- Shared virtual device state.
- Native module resolution.
- Stateful operations.
- Event delivery.
- Failure injection.
- Resource cleanup.
- Real application integration through RNTL.

---

<a name="milestone-7"></a>

## Milestone 7 — Application and device lifecycle separation

### Objective

Distinguish between application lifetime and device lifetime.

This is necessary for testing session restoration, application restarts, persisted storage, and interrupted workflows.

### Proposed model

```text
Virtual device
    |
    +-- Persistent device storage
    +-- Device configuration
    +-- Permissions
    +-- Installed adapters
    |
    +-- Application session 1
    |      React root
    |      Subscriptions
    |      Application timers
    |
    +-- Application session 2
           React root
           Subscriptions
           Application timers
```

### Tasks

- [ ] Define device lifetime.
- [ ] Define application session lifetime.
- [ ] Define foreground and background semantics.
- [ ] Define application termination semantics.
- [ ] Define application relaunch semantics.
- [ ] Preserve appropriate device-owned state across sessions.
- [ ] Dispose application-owned subscriptions and timers.
- [ ] Investigate JavaScript module cache limitations.
- [ ] Investigate application store reset requirements.
- [ ] Document differences between remounting and a real process restart.

### Required scenarios

- Persisted authentication.
- Session expiration.
- Application termination and relaunch.
- Notification-triggered application launch.
- Deep-link-triggered launch.
- Restoring an interrupted activity.
- Storage persistence.
- Permission persistence.

### Completion criteria

The simulator can exercise supported application restart flows without falsely claiming to reproduce a fresh native process.

---

<a name="milestone-8"></a>

## Milestone 8 — Developer experience and packaging

### Objective

Make the simulator as straightforward to configure as a conventional Jest testing environment.

### Desired Jest configuration

```js
module.exports = {
  preset: "react-native-sim",
};
```

Alternatively, provide a configuration helper that extends the standard React Native preset when that is more compatible.

### Desired shared setup

```ts
configureSimulation({
  device: {
    platform: "ios",
  },
  adapters: [asyncStorage(), netInfo(), permissions()],
});
```

### Desired application test

```tsx
test("restores a saved session", async () => {
  await withSimulation(async ({ device }) => {
    await device.storage.seed({
      session: "saved-session",
    });

    await render(<App />);

    expect(screen.getByText("Home")).toBeVisible();
  });
});
```

All APIs above are proposed rather than mandatory signatures.

### Tasks

- [ ] Simplify Jest configuration.
- [ ] Minimize resolver configuration.
- [ ] Minimize import-order restrictions.
- [ ] Investigate compatibility with standard RNTL imports.
- [ ] Evaluate automatic simulation setup and teardown.
- [ ] Preserve explicit simulation scopes where necessary.
- [ ] Provide clear TypeScript interfaces.
- [ ] Improve unsupported-operation diagnostics.
- [ ] Improve missing adapter diagnostics.
- [ ] Document React Native and Expo setup.
- [ ] Document integration with MSW.
- [ ] Validate installation through packed npm artifacts.
- [ ] Evaluate supported dependency version ranges.
- [ ] Remove unnecessary public exports.
- [ ] Remove obsolete standalone runtime dependencies once migration is complete.

### Completion criteria

An independently developed React Native application can adopt the simulator without modifying business logic or introducing extensive per-test mocks.

---

<a name="milestone-9"></a>

## Milestone 9 — Native view runtime investigation

### Objective

Determine whether native view behaviour can be simulated without replacing RNTL or introducing a second renderer.

### Investigation

Study:

- test-renderer host instances.
- Host instance lifecycle.
- Stable host identities.
- Host refs.
- Commit notifications.
- Native view commands.
- React Native Codegen native components.
- RNTL interaction implementation.
- React Native UIManager and Fabric boundaries.

### Tasks

- [ ] Identify supported host-tree observation mechanisms.
- [ ] Investigate stable native view identities.
- [ ] Investigate view mount, update, and unmount notifications.
- [ ] Investigate native command dispatch.
- [ ] Investigate ref-based native operations.
- [ ] Investigate native event delivery to host components.
- [ ] Prototype a small native view state registry.
- [ ] Measure observation overhead.
- [ ] Determine whether upstream extension points are required.

### Constraints

- Do not recreate the previous full-tree snapshot engine.
- Do not duplicate RNTL's host-tree queries.
- Do not introduce a second React renderer.
- Do not depend on private React Fiber internals without an explicit compatibility assessment.
- Prefer incremental host lifecycle updates.
- Treat unsupported host lifecycle access as an architectural blocker.

### Completion criteria

A documented experiment establishes whether native view state can be attached to RNTL's existing host tree reliably.

Do not proceed to broad native view simulation until this experiment succeeds.

---

<a name="milestone-10"></a>

## Milestone 10 — Stateful native views

### Objective

Simulate native view behaviour that is not adequately represented by ordinary React props and synthetic events.

Implement only after Milestone 9 establishes a reliable integration mechanism.

### Priority views

### TextInput

- Focus and blur.
- Selection.
- Cursor position.
- Keyboard activation.
- Keyboard dismissal.
- Submission.
- Native commands.

### ScrollView

- Content offset.
- Scroll commands.
- Scroll events.
- Scroll lifecycle.
- Viewport state when layout information is available.

### FlatList and VirtualizedList

Prefer the real React Native JavaScript implementation.

Supply the native measurement and scrolling behaviour needed by that implementation rather than creating a replacement list component.

### Modal

- Presentation state.
- Dismissal.
- Platform-specific back handling.
- Relevant lifecycle callbacks.

### Image

- Loading.
- Success.
- Failure.
- Configurable image metadata.

### Third-party native views

Define extension points for:

- WebView.
- Video players.
- Maps.
- Camera views.

These should initially expose deterministic state and events, not actual media or graphical rendering.

### Cross-service behaviour

Implement realistic interactions between services.

Examples:

- Focusing an input updates keyboard state.
- Dismissing a modal affects back handling.
- Scrolling updates content offset and emits events.
- Application backgrounding affects supported media playback state.

### Completion criteria

Native view state is deterministic, observable, and tied to the actual host instance lifecycle.

RNTL remains responsible for application-level user interactions and assertions.

---

<a name="milestone-11"></a>

## Milestone 11 — Headless layout experiment

### Objective

Evaluate Yoga integration for layout-dependent application behaviour without graphical rendering.

### Background

React Native uses Yoga for layout calculation.

A headless layout subsystem could enable measurement-dependent integration tests that are difficult to express using RNTL alone.

Layout is an optional expansion beyond the basic jsdom analogy.

### Tasks

- [ ] Investigate Yoga JavaScript, WASM, and native bindings.
- [ ] Identify a compatible Yoga version.
- [ ] Map supported React Native styles to Yoga properties.
- [ ] Investigate host-tree lifecycle integration.
- [ ] Investigate incremental layout updates.
- [ ] Investigate text measurement requirements.
- [ ] Investigate layout event scheduling.
- [ ] Investigate coordinate systems.
- [ ] Investigate scroll offsets and viewport calculations.
- [ ] Implement a small experimental layout adapter.
- [ ] Benchmark layout computation.
- [ ] Compare representative results against actual React Native devices.

### Initial supported operations

- Flexbox layout.
- Width and height.
- Padding and margins.
- Absolute positioning.
- Layout changes after display resizing.
- `onLayout`.
- `measure()`.
- `measureInWindow()`.

### Future operations

- Scroll viewport calculation.
- Virtualized list measurement.
- Keyboard avoidance.
- Geometry-based interactions.
- Hit testing.

### Explicit limitations

Do not attempt to implement:

- Pixel rendering.
- GPU acceleration.
- Full font shaping.
- Native text rendering.
- Visual effects.
- Screenshot comparison.
- Complete Fabric semantics.

Document text measurement approximations.

### Completion criteria

The experiment demonstrates useful layout-dependent application behaviour with acceptable performance and clearly defined accuracy limitations.

---

<a name="milestone-12"></a>

## Milestone 12 — Gestures and animations investigation

### Objective

Evaluate whether deterministic gesture and animation behaviour can be supported at reasonable implementation cost.

### Investigation areas

- React Native responder system.
- Touch event sequences.
- Hit testing.
- Gesture Handler.
- Animated API.
- Reanimated.
- Worklets.
- Animation frame scheduling.
- UI-thread semantics.

### Constraints

Do not assume that JavaScript simulation reproduces native UI-thread execution.

Prefer stateful adapters for supported gesture and animation contracts before attempting full runtime implementations.

### Potential scenarios

- Swipe to dismiss.
- Drag and drop.
- Pan gestures.
- Long press.
- Animation completion callbacks.
- Interrupted animations.
- Gesture cancellation.

### Completion criteria

Produce a feasibility report and implementation proposal.

Broad gesture or animation support is not required for the initial stable release.

---

<a name="milestone-13"></a>

## Milestone 13 — Behavioural conformance testing

### Objective

Establish confidence that simulated behaviour corresponds to real platform behaviour.

### Approach

Create shared behavioural contracts that can be exercised against:

1. The simulated platform.
2. Actual React Native execution on iOS.
3. Actual React Native execution on Android.

Use equivalent observable scenarios rather than requiring identical testing APIs.

### Initial contracts

- AppState transitions.
- Appearance changes.
- Dimensions changes.
- Keyboard events.
- Hardware back handling.
- Linking events.
- Permission transitions.
- Storage behaviour.
- Native module event delivery.
- Subscription cleanup.
- Supported native view commands.
- Layout measurements when available.

### Tasks

- [ ] Define reusable behavioural contract fixtures.
- [ ] Record real-device observations.
- [ ] Compare event ordering.
- [ ] Compare state transitions.
- [ ] Compare error behaviour.
- [ ] Compare platform-specific differences.
- [ ] Document intentional deviations.
- [ ] Track compatibility across supported dependency versions.

### Completion criteria

Each supported capability has evidence appropriate to its fidelity claims.

Where native-device evidence is unavailable, label the capability as unverified rather than claiming conformance.

---

<a name="milestone-14"></a>

## Milestone 14 — Real application pilot

### Objective

Validate the simulator against an independently developed React Native application.

Do not rely exclusively on fixtures designed around simulator capabilities.

### Pilot requirements

The application should contain:

- Multiple navigation flows.
- Authentication.
- Persisted application state.
- Network requests.
- Native module dependencies.
- Application lifecycle handling.
- Permission handling.
- At least one external platform event.

### Required integration scenarios

- Authentication and session restoration.
- Navigation across multiple screens.
- Offline and online transitions.
- Permission denial and subsequent approval.
- Application background and foreground transitions.
- Deep-link navigation.
- Notification-driven navigation where applicable.
- Retry and cancellation.
- Application restart or supported relaunch.
- Error recovery.

### Metrics

Record:

- Number of tests implemented.
- Number of native mocks eliminated.
- Number of required adapters.
- Number of unsupported dependencies.
- Test setup complexity.
- Application source modifications required.
- Execution time.
- Flakiness across repeated runs.
- Differences compared with native E2E tests.

### Completion criteria

The pilot demonstrates meaningful reduction in integration testing friction without compromising the documented behavioural contract.

---

<a name="milestone-15"></a>

## Milestone 15 — Performance and release readiness

### Objective

Ensure the simulator remains suitable for fast, repeated integration testing.

### Benchmark scenarios

Compare:

1. RNTL without the simulator.
2. RNTL with the simulator.
3. Equivalent native E2E flows where practical.

Measure:

- Test environment startup.
- Initial application rendering.
- Cross-screen navigation.
- User interactions.
- Native module calls.
- Platform event delivery.
- Timer advancement.
- Application cleanup.
- Memory usage.
- Complete test suite execution.

### Methodology

- Use equivalent observable scenarios.
- Separate startup costs from steady-state execution.
- Record cold and warm execution.
- Include independent repetitions.
- Report p50 and p95 where appropriate.
- Measure adapter overhead independently.
- Record hardware and software versions.
- Avoid machine-specific CI thresholds until a reliable baseline exists.

### Compiled implementation decision

Consider Rust, C++, or WASM only if profiling identifies substantial computational bottlenecks.

Potential candidates:

- Layout computation.
- Native view state management.
- Hit testing.
- Gesture recognition.
- Large-scale event processing.

Do not introduce a compiled backend for lightweight platform services or native module registration without measured justification.

### Release readiness

- [ ] Stable public API.
- [ ] Documented compatibility matrix.
- [ ] Clear installation instructions.
- [ ] Adapter development guide.
- [ ] External consumer validation.
- [ ] Real application pilot.
- [ ] Behavioural conformance evidence.
- [ ] Performance baseline.
- [ ] Known limitations.
- [ ] Migration documentation.
- [ ] CI validation.

---

## Target developer experience

The following example represents the long-term experience the project should enable.

```tsx
import { render, screen, userEvent } from "@testing-library/react-native";

import { withSimulation } from "react-native-sim";

test("resumes an interrupted activity", async () => {
  await withSimulation(async ({ device }) => {
    const user = userEvent.setup();

    await render(<App />);

    await user.press(screen.getByText("Start activity"));

    await device.clock.advanceBy(60_000);

    await device.app.background();

    await device.network.setOffline();

    await device.clock.advanceBy(300_000);

    await device.network.setOnline();

    await device.app.foreground();

    expect(screen.getByText("Resume activity")).toBeVisible();

    await user.press(screen.getByText("Resume activity"));

    expect(screen.getByText("Activity resumed")).toBeVisible();
  });
});
```

The application uses normal React Native imports.

RNTL owns rendering and user interactions.

React Native Sim controls external device behaviour.

No emulator is required for the supported scenario.

---

## Proposed package structure

Start with a modular single package. Introduce a monorepo only when independently distributed adapters or packages justify it.

```text
react-native-sim/
├── src/
│   ├── core/
│   │   ├── device.ts
│   │   ├── context.ts
│   │   ├── simulation.ts
│   │   ├── events.ts
│   │   ├── clock.ts
│   │   └── registry.ts
│   ├── platform/
│   │   ├── app-state/
│   │   ├── display/
│   │   ├── appearance/
│   │   ├── keyboard/
│   │   ├── accessibility/
│   │   ├── connectivity/
│   │   ├── permissions/
│   │   ├── linking/
│   │   └── back-handler/
│   ├── adapters/
│   │   ├── contracts/
│   │   ├── async-storage/
│   │   ├── netinfo/
│   │   └── permissions/
│   ├── bindings/
│   ├── jest/
│   ├── rntl/
│   ├── views/
│   └── layout/
├── test/
│   ├── unit/
│   ├── integration/
│   ├── contracts/
│   └── conformance/
├── fixtures/
│   └── consumer/
├── examples/
├── benchmarks/
└── docs/
    ├── architecture.md
    ├── compatibility.md
    ├── implementation-plan.md
    ├── adapters.md
    ├── performance.md
    └── limitations.md
```

This structure is illustrative. Avoid reorganizing existing files unless the change provides a clear architectural benefit.
