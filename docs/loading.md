# Module resolution

The RNTL integration extends the standard React Native Jest preset for
the application directories passed to its resolver. Its resolver delegates ordinary requests to React
Native's resolver. The RN Babel preset transforms application imports and
the allowlisted React Navigation, Screens, and Safe Area packages.

## Scoped bindings

The public [resolver factory](../src/rntl/resolver.cjs) accepts a list of
application directories. It intercepts bare `react-native` imports from those
directories and the React Navigation native package's entry directory. The
[platform facade](../src/rntl/platform.ts) preserves the original React Native
exports and supplies four scoped bindings:

- `NativeModules` and `TurboModuleRegistry` look up module factory instances.
- `BackHandler` subscribes to and dispatches mount-local hardware back events.
- `Linking` reads the initial URL and receives runtime URL events.

React Native components and Platform retain the standard preset's behavior.
RNTL, Screens, and Safe Area resolve through the standard preset. React
Navigation gets scoped back and URL services from its native hooks. Applications
can also pass explicit URL handlers through the public linking configuration.

The application source uses normal package imports. Add directories to
interception deliberately and test imports from those directories. Keep
RNTL and the renderer on the same React installation. See the [Jest setup](jest.md)
for import order, cleanup, and a native spec example.
