# Module resolution

The RNTL integration extends the standard React Native Jest preset for one
application fixture. Its resolver delegates ordinary requests to React
Native's resolver. The RN Babel preset transforms application imports and
the allowlisted React Navigation, Screens, and Safe Area packages.

## Scoped bindings

The [integration resolver](../experiments/rntl-v14/resolver.cjs) intercepts
only bare `react-native` imports from the integration and example directories.
The [platform facade](../experiments/rntl-v14/platform.ts) forwards the
original React Native exports and supplies four scoped bindings:

- `NativeModules` and `TurboModuleRegistry` look up module factory instances.
- `BackHandler` subscribes to and dispatches mount-local hardware back events.
- `Linking` reads the initial URL and receives runtime URL events.

React Native components and Platform retain the standard preset's behavior.
RNTL, React Navigation, Screens, and Safe Area resolve through the standard
preset. To connect URL delivery to React Navigation, pass the scoped
`getInitialURL` and `subscribe` through the public linking configuration.

The application source uses normal package imports. Add directories to
interception deliberately and test imports from those directories. Keep
RNTL and the renderer on the same React installation. See the [Jest setup](jest.md)
for import order, cleanup, and a native spec example.
