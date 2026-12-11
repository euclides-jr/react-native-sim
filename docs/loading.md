# Module resolution

The public [resolver factory](../src/rntl/resolver.cjs) creates a resolver for
a Jest project using the standard React Native preset. Call it with no
arguments. Put suites that need the unmodified preset in a separate Jest
project. The old application-directory filter is no longer needed.

```js
// rntl-resolver.cjs
const createPlatformResolver = require("react-native-sim-prototype/rntl/resolver");

module.exports = createPlatformResolver();
```

Add the packaged simulator and the React Navigation dependencies used by
the app to the Jest transform allowlist, as in the
[packed consumer configuration](../fixtures/consumer/jest.config.cjs).

## Supported bindings

| Request                                                  | Behavior                                                                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `react-native`                                           | All app and dependency importers receive the same facade. It preserves RN's component exports and forwards four platform bindings. |
| `react-native/Libraries/BatchedBridge/NativeModules`     | Its default export is the same `NativeModules` object as the public facade.                                                        |
| `react-native/Libraries/TurboModule/TurboModuleRegistry` | Its named lookup functions are shared with the public facade.                                                                      |

The two deep paths support the optional `.js` suffix. The facade supplies
`NativeModules`, `TurboModuleRegistry`, `BackHandler`, and `Linking`.
React Navigation's normal bare import sees scoped back and URL events.
Other requests delegate to the standard RN resolver, including React
Native's internal relative imports. The explicit `react-native/index.js`
entry remains the original RN package, which the facade uses to obtain
components and preset bindings.

The installed RN registry first checks a captured native proxy, then checks
the BatchedBridge module table. The standard Jest preset already mocks that
table for built-in modules such as DeviceInfo. Redirecting internal relative
imports would also change the paths used to register those mocks. Scoping
the supported package-qualified bindings through Jest keeps that bootstrap
intact. RN's `NativeEventEmitter` also remains the original implementation:
it uses the existing device emitter and does not provide generic scoped
native event delivery. JSI and Fabric stay outside this contract.

## Scope and import order

Registered native module factories take precedence over preset bindings in
an active scope. Other names retain the preset's native modules where
available. NativeModules presence checks and enumeration include the modules
visible in the current scope. Missing optional TurboModuleRegistry lookups
return null. Missing required lookups and unsupported scoped members fail
explicitly.

Import Codegen-style specs inside `withSimulation()` when possible. For an
eager spec, call the public `declareNativeModuleImports(["Name"])` in Jest
setup before importing it. Declarations allow names to resolve to handles
outside a scope; reading methods or constants still needs a live scope.
A declared name without an active factory has no preset fallback. Cached
handles and method references look up the instance in the calling scope,
including when first obtained from a preset module before a scope opens.

The packed consumer verifies resolution from a nested application spec and
an installed dependency, both lookup APIs, supported deep paths, eager
imports, cached handles, and independent factory instances. Keep RNTL and
the renderer on the same React installation. See the [Jest setup](jest.md)
for test lifecycle and cleanup.
