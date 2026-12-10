# Headless compatibility contract

This contract describes the tested simulation surface, not full React Native
compatibility. `npm test` runs the contracts against the pinned dependencies.

## Module resolution and versions

Register `tsx` and `src/register.mjs` before importing an app. Both ESM imports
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

Bundled navigation PNG icons resolve to URI descriptors without image decoding.
Node 22.24+ or Node 24.24+ is required. Older releases such as 22.15 and 24.0 fail
with the combined synchronous/tsx module loaders; the minimums are the verified
maintenance releases. No package-source workaround is applied.

## Supported behavior

| Surface             | Contract                                                                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core hosts          | `View`, `Text`, `Pressable`, `TextInput`, and `Image` produce host nodes; no native layout or ref methods.                                                                                                                          |
| Queries             | Explicit accessibility labels override nested visible text. `hidden`, `accessibilityElementsHidden`, `aria-hidden`, and flattened `display: none` hide whole subtrees. Full ARIA parity is not implemented.                         |
| Press/text actions  | Direct `onPress`/`onChangeText` invocation inside async `act()`; disabled and read-only views reject interaction. No responder negotiation or realistic gesture/key sequence.                                                       |
| Styles and platform | Style creation/flattening/composition, absolute-fill constants, and a one-unit hairline. Fixed iOS 18 fixture, 390 × 844 logical units, scale/font scale 1, LTR. No device claim or dynamic `Dimensions` events.                    |
| Navigation          | Official native-stack JS view; typed props, navigation hooks, route params, retained screen state, focus/blur, `useIsFocused`, and `useFocusEffect` cleanup. No forged blur events for removed screens.                             |
| Screens             | `ScreenContainer`, `ScreenStack`, `ScreenStackItem`, and `Screen` host boundaries. Activity 0 hides descendants without unmounting; 1 and 2 allow content, subject to accessibility hiding. Native-stack supplies route visibility. |
| Back                | Per-mount Android-style `hardwareBackPress` delivery, reverse registration order, duplicate-handler suppression, early consumption, removal, and cleanup. Unhandled back returns `false`; native app exit throws.                   |
| Safe area           | Provider-owned initial metrics, nested initial inheritance, context hooks, and injected insets/frame changes. Missing-provider hooks throw. No device measurement or live native inset observer.                                    |
| `SafeAreaView`      | Numeric padding/margin with edge arrays or additive/maximum/off modes; styles recompute when insets change. Percentage spacing on applied edges rejects. Computed props are tested, not pixels.                                     |
| Animated            | Host wrappers, scalar values, `useAnimatedValue`, and a derived header-height scalar for navigation context. `timing`, `spring`, and invocation of bound native animated events throw.                                              |
| URL listeners       | Registration/removal only; URL reads, opens, and event delivery remain unsupported.                                                                                                                                                 |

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
390 × 844 fixture. Updating safe-area frame does not change `Dimensions`.

Use native-stack options `headerShown: false`, `animation: "none"`, and
`gestureEnabled: false`. Requests for native headers, transitions, modal
presentation, gestures, and freezing reject. Appearance/transition/dismissal
callbacks are not synthesized; navigation focus events come from React Navigation.
Frame callbacks still use ordinary Node timers, not a deterministic scheduler.

## Evidence and boundaries

- `examples/navigation-app.tsx` imports only public application dependencies;
  it knows nothing about the simulator runtime or adapters.
- `test/flow.test.tsx` mounts it and checks navigation, native JS view selection,
  focus/blur on forward navigation, focus-effect cleanup on blur/unmount, back,
  safe-area updates, and isolation between live mounts.
- `test/back-handler.test.tsx` checks priority, consumption, duplicate suppression,
  removal during dispatch, propagated errors, and leaked-handler isolation.
- `test/safe-area.test.tsx` checks context updates, nested providers, copied metrics,
  invalid input, missing providers, and rendered safe-area spacing props.
- `test/screens.test.tsx` checks visibility/state retention and explicit rejection
  of unsupported native features. Existing engine/runtime tests preserve earlier
  contracts.

Physical button input, native screen animations, layout, header measurement,
modals, gestures, freezing, full accessibility parity, native modules, deep
linking, and deterministic scheduling need further implementations and evidence.
The adapters intentionally do not claim these capabilities.
