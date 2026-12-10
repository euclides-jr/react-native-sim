# Headless compatibility contract

This contract describes the tested simulation surface, not full React Native
compatibility. `npm test` runs the contracts against the pinned dependencies.

## Module resolution and versions

An opt-in [Jest 30.5.2 integration](jest.md) provides its own resolver,
transformer, environment, and public Jest runtime entry. It runs without Node
preload flags. The Node bootstrap contract below remains the internal regression
path. Jest uses transformed CommonJS execution, not native ESM; its timer and
module-reload restrictions are documented separately.

Register `tsx` and `react-native-sim-prototype/register` before importing an app.
Public package exports and the shared Node/Jest platform, alias, package-entry,
and asset rules are specified in [the loading contract](loading.md). Both ESM imports
and CommonJS `require("react-native")` resolve to the host adapter. The loader also
maps `react-native-safe-area-context` and `react-native-screens` to bounded
adapters. Deep `react-native/*` imports and missing named exports fail explicitly.

The actual React Native package supplies upstream types and peer dependencies.
Its device runtime is never loaded by the configured test command. Type checking
is strict for source, examples, and tests; `skipLibCheck` avoids conflicting
upstream Node, DOM, React Native, and navigation declarations. Types alone do not
prove runtime support.

The resolver selects React Navigation's native linking, document-title, and back
hooks, plus `NativeStackView.native.js` from the official native-stack package.
The real container, router, descriptors, hooks, and native JS view run unchanged
against the adapters. Integration tests assert `ScreenStack` and `Screen` host
nodes so accidentally selecting the portable view cannot pass unnoticed. This is
not evidence of UIKit, Android, Fabric, or native screens execution.

Configured application image assets and bundled navigation PNG icons resolve to
URI descriptors without image decoding. Application files use the selected process profile for extension precedence.
Node 22.24+ or Node 24.24+ is required. Older releases such as 22.15 and 24.0 fail
with the combined synchronous/tsx module loaders; the minimums are the verified
maintenance releases. No package-source workaround is applied.

## Supported behavior

| Surface             | Contract                                                                                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core hosts          | `View`, `Text`, `Pressable`, `TextInput`, and `Image` produce host nodes; no native layout or ref methods.                                                                                                                                    |
| Queries             | Explicit accessibility labels override nested visible text. `hidden`, `accessibilityElementsHidden`, `aria-hidden`, and flattened `display: none` hide whole subtrees. Full ARIA parity is not implemented.                                   |
| Press/text actions  | Direct `onPress`/`onChangeText` invocation inside async `act()`; disabled and read-only views reject interaction. No responder negotiation or realistic gesture/key sequence.                                                                 |
| Styles and platform | Style creation/flattening/composition, absolute-fill constants, and a one-unit hairline. Process-selected iOS or Android fixture, scale/font scale 1, LTR. No device claim or dynamic `Dimensions` events.                                    |
| Navigation          | Official native-stack JS view; typed props, navigation hooks, route params, retained screen state, focus/blur, `useIsFocused`, and `useFocusEffect` cleanup. No forged blur events for removed screens.                                       |
| Screens             | `ScreenContainer`, `ScreenStack`, `ScreenStackItem`, and `Screen` host boundaries. Activity 0 hides descendants without unmounting; 1 and 2 allow content, subject to accessibility hiding. Native-stack supplies route visibility.           |
| Back                | Per-mount Android-style `hardwareBackPress` delivery, reverse registration order, duplicate-handler suppression, early consumption, removal, and cleanup. Unhandled back returns `false`; native app exit throws.                             |
| Safe area           | Provider-owned initial metrics, nested initial inheritance, context hooks, and injected insets/frame changes. Missing-provider hooks throw. No device measurement or live native inset observer.                                              |
| `SafeAreaView`      | Numeric padding/margin with edge arrays or additive/maximum/off modes; styles recompute when insets change. Percentage spacing on applied edges rejects. Computed props are tested, not pixels.                                               |
| Animated            | Host wrappers, scalar values, `useAnimatedValue`, and a derived header-height scalar for navigation context. `timing`, `spring`, and invocation of bound native animated events throw.                                                        |
| Native modules      | Explicit factories create lazy per-simulation JS instances. `NativeModules` and TurboModuleRegistry share them. Required misses, missing members, invalid/circular factories, and mutation fail; optional TurboModule `get()` returns `null`. |
| Virtual scheduling  | App-context global timeouts, intervals, immediates, and frame callbacks wait for explicit advancement; stable deadline/FIFO order, cancellation, bounded draining, and close cleanup.                                                         |
| URL listeners       | Per-mount initial URLs and runtime URL delivery with removable subscriptions.                                                                                                                                                                 |

## Queries and async observation

```tsx
const email = { testID: "email-field" };
const signIn = { role: "button", name: "Sign in" };

await app.type(email, "reader@example.com");
app.expectValue(email, "reader@example.com");
await app.press(signIn);
app.expectEnabled(signIn, false);
await app.findBy({ text: "Signed in" }, { advanceTimers: true });
app.expectAbsent({ text: "Signing in" });
```

Selectors combine fields with AND. Text and name match exactly and are
case-sensitive by default. Set `exact: false` for substring matching on those
two fields. Test IDs, roles, input values, and requested state fields always
match exactly. Text queries target Text hosts and concatenate their visible
nested text in tree order, including original whitespace. For names, the
simulator uses `aria-label`, then `accessibilityLabel`, then visible descendant
text. Explicit `role` takes precedence over `accessibilityRole`; TextInput
defaults to `textbox`. Roles on other hosts come from app markup. State covers
disabled, selected, checked (including mixed), busy, and expanded. The
corresponding ARIA prop takes precedence where provided. A control's own
`disabled` prop also disables interaction. Input values reflect the controlled `value` or the current uncontrolled value.
Uncontrolled inputs initialize from `defaultValue` or an empty string.

Use `within: { testID: "form" }` to search descendants of matching scope
roots. Overlapping scopes yield each descendant once. All queries prune hidden
subtrees. `getBy` and `expectPresent` require one result; `queryBy` returns
undefined for zero and rejects duplicates; `queryAll` returns an array in tree
order. `expectAbsent` requires zero results. `expectEnabled`, `expectValue`,
and `expectState` check a single selected view. Query failures show matching
candidates and a bounded visible tree excerpt. Legacy string actions and
`visible(label)` keep exact label lookup. Snapshots and query results are
copies; their IDs are local to the current snapshot. Actions accept selectors
and resolve them against the current tree.

`findBy` retries a unique query. `waitFor` retries failed simulator queries
and Node/Jest assertions from a synchronous check and returns its successful
result. Await these operations sequentially with other runtime actions. The
runtime flushes React and microtasks before the first check and between checks.
Ordinary waits poll on a host clock and leave virtual time untouched. With
`advanceTimers: true`, waits use a virtual clock budget and check after advancing
through polling points with scheduled work, including timers due at the timeout
boundary. Virtual waits do not sleep for host I/O and have a total limit of
1000 virtual callbacks per wait. Both modes default to a 1000 ms timeout and
10 ms interval. Timeout errors include the last failure. Unexpected callback
errors and unhandled application action rejections propagate.
Use assertions or queries inside the callback so that a failed observation
throws and can be retried.

## URL delivery

Pass `initialURL` to `mount`, `createSimulator`, or Jest `render` before mounting
an app that reads `Linking.getInitialURL()`. The async read returns that URL or
`null`. Await `app.deliverURL(url)` to dispatch a runtime URL event with a
`{ url }` payload. Absolute URLs may use custom schemes. Subscriptions belong
to the mount that registers them, run in registration order, and can be removed
idempotently. Subscription changes take effect on the next delivery. Closing
the mount clears all listeners. Delivery owns the React
act boundary. Synchronous listener errors reject delivery, and rejected listener
promises are observed through the runtime's async error handling. The adapter
supports inbound URLs. Native `openURL` throws.

## Bounded lists and input interactions

`FlatList` renders all supplied rows in data order, up to 1000 items. It supports
`data`, `renderItem`, `keyExtractor`, and the documented host props `testID`,
`accessibilityLabel`, `accessibilityRole`, `accessibilityElementsHidden`,
`aria-hidden`, and `style`. Keys default to the item's key, then its id, then its
index. Duplicate keys reject. Stable keys preserve row state on reorder. The
list is a headless host boundary. Unsupported props, ref operations, and
separator updates reject. The simulator models mounted content without viewport
visibility, scrolling, or virtualization.

`focus`, `blur`, `clear`, and `submit` accept a visible TextInput selector.
Focus is exclusive per mount. Focus transfer sends end-editing and blur on the
previous input before focus on the next. Hidden or unmounted inputs lose focus
without synthetic events. `clear` uses the same text-change path as replacing the
input with an empty string. The controlled prop stays authoritative, and
uncontrolled edits persist for the lifetime of the input host.

`submit` directly dispatches `onSubmitEditing` with `nativeEvent.text` and can be
used without focusing first. Default single-line submission, or explicit
`blurAndSubmit`, sends submit before end-editing and blur if the input is focused.
`submitBehavior="submit"` keeps focus. Legacy `blurOnSubmit` applies when the
explicit behavior is absent. Multiline newline insertion rejects. Focus, blur,
and end-editing callbacks receive the same text-only payload. These are synthetic
callbacks without keyboard, selection, responder, or bubbling behavior.

## Platform profiles

Set `REACT_NATIVE_SIM_PLATFORM=android` before starting Node or Jest to select
the Android API 35 fixture (412 × 915). The default is the iOS 18 fixture
(390 × 844). Both are LTR, use scale and font scale 1, and initialize safe-area
insets to zero. The selected profile governs `Platform.OS`, `Platform.Version`,
`Platform.select`, `Dimensions`, and [application file selection](loading.md).
Use separate runs for different profiles.

## Runtime controls

```tsx
const app = await mount(<NavigationApp />);
try {
  await app.press("Start");
  const handled = await app.back();
  // false at the root means no subscriber handled it, without exiting Node.

  await app.setSafeArea({
    frame: { x: 0, y: 0, width: 800, height: 600 },
    insets: { top: 20, right: 0, bottom: 10, left: 0 },
  });
} finally {
  await app.close();
}
```

Back subscriptions belong to the mount where effects/actions register them.
`back()` dispatches only to that app and flushes resulting React updates. Register
handlers inside a mounted app, preferably with effect cleanup, rather than at
module import time. Closing is idempotent and removes even forgotten subscriptions.
Actions on closed apps reject. Mount failures also unmount and reset the engine.

`setSafeArea(metrics, providerLabel?)` requires one matching provider; with several,
identify the target by its `accessibilityLabel`. Metrics are copied and validated:
all fields must be finite, and sizes/insets nonnegative. Updates affect that
provider only. Nested providers inherit initial metrics at mount; later native
insets events remain provider-specific. Initial props are initial values, not a
controlled update API. A provider with no metrics or parent uses the zero-inset
frame for the selected profile. Updating safe-area frame does not change
`Dimensions`.

Use native-stack options `headerShown: false`, `animation: "none"`, and
`gestureEnabled: false`. Requests for native headers, transitions, modal
presentation, gestures, and freezing reject. Appearance/transition/dismissal
callbacks are not synthesized; navigation focus events come from React Navigation.
Frame callbacks created inside app context now use the virtual queue below. Host
callbacks outside simulation context keep ordinary Node timing.

## Native module registration

The Jest runtime additionally supports configure({ nativeModules }) in a shared
setup file and render(element, { wrapper?, nativeModules? }). After explicit
configuration, static spec lookup outside a simulation returns handles for
declared names without instantiating factories. Member access still requires an
active simulation; required undeclared names fail and optional get returns null.
Each rendered app receives fresh factory instances, and its own registry takes
precedence over declarations. This does not support import-time method calls or
captured constants. The Node path below retains its explicit run() contract.

`mount(element, { engine?, nativeModules? })` creates a fresh simulation.
`mount(element, engine)` remains available for existing engine consumers. Module
registrations are named synchronous factories returning objects with own methods
and constants. Use fresh state in each factory; returning the same shared object
from several factories intentionally shares user-owned state and defeats isolation.

For Codegen-style specs that call `getEnforcing()` during module evaluation,
create the context before importing the app:

```tsx
import React from "react";
import { createSimulator } from "../src/runtime.tsx";

const simulator = createSimulator({
  nativeModules: {
    NativeStorage: () => {
      const values = new Map<string, string>();
      return {
        getItem: (key: string) =>
          new Promise<string | null>((resolve) => {
            setTimeout(() => resolve(values.get(key) ?? null), 50);
          }),
        setItem: (value: string, key: string) => {
          values.set(key, value);
        },
      };
    },
  },
});
try {
  const { NativeModuleApp } = await simulator.run(
    () => import("../examples/native-module-app.tsx"),
  );
  const app = await simulator.mount(<NativeModuleApp />);
  await app.press("Load");
  app.visible("loading");
  await app.advanceTime(50);
  app.visible("empty");
} finally {
  await simulator.close();
}
```

A simulator owns one mount. Its `run()` provides initialization/import context;
`close()` also disposes a simulator that has not mounted. Factory instances are
lazy, reused within one simulation, and removed on close. No native modules are
silently pre-registered. BackHandler and other existing host fixtures remain
separate adapters, not real native bindings.

`NativeModules.Name` and `TurboModuleRegistry.getEnforcing("Name")` reject missing
modules. `TurboModuleRegistry.get("Name")` returns `null` for an unregistered
optional dependency. Access outside a simulation context fails with guidance to
use `createSimulator().run()`. Missing methods/constants and namespace/module
assignment fail explicitly. The supported surface is named lookup and own-member
access, not general enumeration or prototype-method emulation.

Cached native handles and method functions resolve the current simulation at
access/invocation time, so reusing the imported example in another app does not
retain its first module instance. Normal ESM module caching still applies:
constants destructured or other JS state captured once during import are not
magically re-evaluated. This is a JS registry, not Codegen, JSI, a native bridge,
or an automatic mock for arbitrary packages.

## Virtual scheduling

The bootstrap installs context-aware global timer functions. In a simulation,
`setTimeout`, `setInterval`, `setImmediate`, and `requestAnimationFrame` enqueue
work; their corresponding cancellation functions remove it. Outside a simulation,
Node timers and any existing frame implementation keep host behavior. Handles in
a simulation are numeric tokens, not Node Timeout/Immediate objects with methods
such as `unref()` or `refresh()`. Cancelling another app's token cannot affect it.

- Time starts at zero. `app.now()` reads milliseconds and `app.pendingTimers()`
  counts queued callbacks, including callbacks scheduled by dependencies.
- `await app.advanceTime(ms, limit = 1000)` runs deadlines through the target time.
  `await app.runAllTimers(limit = 1000)` drains remaining work to its last deadline.
  Both reject invalid arguments or excessive callback counts rather than hanging.
- Equal deadlines run in insertion order. Timeout/immediate jobs due now run with
  `advanceTime(0)`. Negative delays clamp to zero, intervals have a one-millisecond
  minimum, and frames target the next 16-millisecond boundary with a virtual
  timestamp. This is a defined headless queue, not full RN event-loop/frame parity.
- React updates, effects, and native JS promise microtasks settle at each callback
  boundary before another deadline is selected. Effect-created timers are based
  on that deadline, not the final advancement target.
- Actions await dispatch rather than an async handler's full completion. Immediate
  promise work flushes normally; timer-backed completion requires explicit clock
  advancement. Rejections from returned handler/timer promises are captured and
  surface at an update/control boundary, without unhandled rejections.
- Recurring intervals and recursive zero-delay timers must be cancelled or hit the
  callback limit. After a callback error/limit, time stays at the last executed
  deadline; callers can inspect state or close the app. Closing discards queued
  work, subscriptions, registry instances, and deferred errors.

Await controls sequentially; overlapping React `act()` operations are not a
supported concurrency API. Native promises/microtasks use the JS engine, while
Date, `performance.now()`, explicit `node:timers`/`node:timers/promises` imports,
network, and filesystem I/O remain real. Only frame timestamps and the virtual
clock are simulated. This does not claim whole-process deterministic execution.

## Evidence and boundaries

The [external consumer inventory](consumer-compatibility.md) records installation,
standalone screen mounting, service/store integration, and current adoption
behavior against a separate npm install. The full fixture submits its form,
renders the catalog, and navigates to a detail screen and back. The standalone
login fixture also verifies async success and failure.

- `examples/navigation-app.tsx` imports only public application dependencies;
  it knows nothing about the simulator runtime or adapters.
- `test/flow.test.tsx` mounts it and checks navigation, native JS view selection,
  focus/blur on forward navigation, focus-effect cleanup on blur/unmount, back,
  safe-area updates, and isolation between live mounts.
- `test/back-handler.test.tsx` checks priority, consumption, duplicate suppression,
  removal during dispatch, propagated errors, and leaked-handler isolation.
- `test/safe-area.test.tsx` checks context updates, nested providers, copied metrics,
  invalid input, missing providers, and rendered safe-area spacing props.
- `test/native-modules.test.tsx` checks lazy/cached lookups, required and optional
  misses, factory errors, isolated state, import-time specs, and async completion.
- Simulator Jest bootstrap contracts check lazy static handles, wrappers, per-render
  adapter overrides, fresh state, and failed-provider cleanup. Ordinary login
  tests use shared setup and static application imports; the existing RN Jest
  preset is exercised in a separate project to verify coexistence.
- `test/scheduler.test.tsx` checks deadline/microtask order, state effects, frames,
  cancellation, bounded recurrence, async errors, host timing, and mount isolation.
- `test/screens.test.tsx` checks visibility/state retention and explicit rejection
  of unsupported native features. Existing engine/runtime tests preserve earlier
  contracts.

Physical button input, native screen animations, layout, header measurement,
modals, gestures, freezing, full accessibility parity, actual native bindings, deep linking, and deterministic
control of wall clocks or host I/O need further implementations and evidence.
The adapters intentionally do not claim these capabilities.
