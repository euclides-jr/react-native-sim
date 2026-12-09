# Headless compatibility contract

This contract describes the tested simulation surface, not full React Native
compatibility. `npm test` runs the contracts against the pinned dependencies.

## Module resolution

Register `tsx` and `src/register.mjs` before importing an app. Both ESM imports
and CommonJS `require("react-native")` resolve to the same host adapter. Deep
`react-native/*` imports fail with a descriptive error. Missing named exports
(for example, `NativeModules`) fail during ESM module linking.

The actual React Native package supplies upstream types and satisfies peer
dependencies. Its device runtime is never loaded by the configured test command.
Type checking remains strict for source and tests; `skipLibCheck` avoids conflicts
between upstream Node, DOM, React Native, and navigation declarations.

The resolver selects React Navigation's native linking, document-title, and back
subscription hooks so the container doesn't require a browser. The official
native-stack navigator and its portable JS view are otherwise used unchanged.
Its bundled PNG icons resolve to URI descriptors, without decoding images.

## Supported behavior

| Surface                                           | Contract                                                                                                                                                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `View`, `Text`, `Pressable`, `TextInput`, `Image` | Host nodes in the output tree; no native layout or ref methods.                                                                                                                                                                    |
| Text labels                                       | Explicit accessibility labels take precedence; otherwise nested visible text is concatenated.                                                                                                                                      |
| Visibility                                        | `hidden`, `accessibilityElementsHidden`, `aria-hidden`, and flattened `style.display === "none"` hide whole subtrees.                                                                                                              |
| Interactions                                      | Direct `onPress` and `onChangeText` invocation; disabled and read-only views reject interaction.                                                                                                                                   |
| `StyleSheet`                                      | `create`, `flatten`, `compose`, absolute-fill constants, and a one-unit hairline; no pixel rendering.                                                                                                                              |
| Platform and dimensions                           | Fixed iOS fixture, version 18, 390 × 844 logical units, scale/font scale 1, LTR. No device claim or dynamic resizing.                                                                                                              |
| Safe area                                         | Context provider with fixed zero insets and the fixture frame; no device inset events.                                                                                                                                             |
| Animated                                          | Host wrappers and a stored scalar value for navigation context; `timing` and `spring` throw.                                                                                                                                       |
| Navigation                                        | Real `NavigationContainer`, native-stack navigator, typed screen props, `useNavigation`, `useRoute`, navigation/back, route params, and retained screen state. Headers are disabled and animation is `none` in the supported flow. |
| Back/URL listeners                                | Subscription registration and cleanup only; no hardware or URL event delivery. URL reads/opens and native app exit throw.                                                                                                          |

Frame callbacks use ordinary Node timers for dependency compatibility. This is
not deterministic scheduling and does not simulate native transitions.

## Evidence and boundaries

`test/compatibility.test.tsx` verifies package resolution, host interactions,
visibility, and rejection of unsupported imports/operations.
`test/flow.test.tsx` imports the official navigation packages directly and uses
real navigation hooks to complete Start → Form → Done → Back → Done, retaining
the typed email. Existing engine and runtime tests cover isolation, disabled
controls, read-only inputs, nested text, state updates, and cleanup.

Native screen transitions, header measurement, safe-area changes, hardware back
delivery, gestures, linking, native modules, and native refs need further adapters
and contracts. `react-native-screens` is installed as a peer dependency but its
native implementation is not substituted or tested by this milestone.
