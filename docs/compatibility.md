# RNTL platform compatibility

The supported integration uses RNTL v14 with the standard React Native Jest
preset and a project-scoped resolver. RNTL owns React rendering, queries,
accessibility, visibility, assertions, UI events, and unmounting. React
Navigation owns route state and focus.

## Tested versions

| Component                                | Version          |
| ---------------------------------------- | ---------------- |
| React                                    | 19.1.0           |
| React Native and RN Babel preset         | 0.80.2           |
| React Native Testing Library             | 14.1.1           |
| test-renderer and React reconciler       | 1.1.0 and 0.32.0 |
| Jest                                     | 30.5.2           |
| React Navigation native and native-stack | 7.5.3 and 7.21.2 |
| react-native-screens                     | 4.23.0           |
| react-native-safe-area-context           | 5.6.2            |

CI runs the RNTL integration across Node 22, 24, and 26. The repository's Node engine
range is Node 22.24+ or Node 24.24+.

## Virtual device

Each `withSimulation()` callback receives a fresh `device` with
`advanceTime(ms)`, `back()`, and `deliverURL(url)`. The existing top-level
controls invoke the same operations. A device owns the virtual clock, event
subscriptions, native module instances, and the initial URL configured for
its simulation. Closing the scope releases those resources and rejects
further calls through retained device controls.

## Native modules

Each scope instantiates registered modules lazily from synchronous factories.
[Supported package imports](loading.md) share their scoped bindings across
application code and dependencies. React Native internals keep the preset
bridge and emitter.
`NativeModules` and `TurboModuleRegistry` share those instances. Optional
`TurboModuleRegistry.get()` returns null for missing modules; required
lookups and unsupported members fail. Cached module handles resolve their
instance through the active scope. Instance state is fresh per scope.
Application-owned stores and JavaScript module caches follow their ordinary
lifetime.

## Virtual timers

Application-context timeouts, intervals, immediates, and frame callbacks enter
the scope's queue. Drive work using `advanceTime(ms)`. The queue runs callbacks
by deadline, breaking ties by queue insertion order. Each recurring interval
occurrence gets a new queue position. The integration bounds each advance
to 1,000 callbacks. Closing a scope discards queued timers. Promise microtasks,
explicit Node timer imports, Date, performance, and I/O use host behavior.
RNTL async queries observe updates and do not advance the application clock.

## Hardware back

`back()` dispatches within the active scope and reports whether a subscriber
handled the event. Delivery follows Android-style reverse registration order
and stops on a handled event. The fixture verifies subscription, UI updates,
and removal through the scoped adapter. The resolver also routes React
Navigation's native hook through the scoped binding. The installed consumer
opens a screen, injects back, and asserts the previous screen's retained form.

## Inbound URLs

Set `initialURL` to supply the value returned by `Linking.getInitialURL()`.
Use `deliverURL(url)` to emit a runtime `{ url }` event. Absolute URLs may use
custom schemes. Subscriptions are mount-local and changes to the listener
list apply to the next dispatch. Closing the scope clears listeners.
Pass the adapter's initial URL and subscription to React Navigation via its
public linking options. The adapter handles inbound URLs; outbound native URL
opening is outside the contract.

## Component and device boundaries

The React Native preset supplies the tested RN host behavior, including
TextInput and Pressable. Safe Area uses provider-supplied initial metrics.
Runtime inset injection and simulator-selected Android resolution are outside
the RNTL integration's verified profile.

RNTL default queries exclude hidden screens. Explicitly selecting hidden
elements can still permit `fireEvent` dispatch. Visibility assertions describe
rendered host state. Layout, viewport visibility, native transitions,
responder behavior on devices, actual native modules, and device storage
require separate device evidence.
