# RNTL consumer coverage

The repository's test application fixtures use real React Navigation and
React Native package imports. The RNTL suite verifies application flow and
platform behavior in a standard React Native Jest environment.

| Flow            | Evidence                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Navigation      | Initial screen, forward/back navigation, route parameters, focus/blur, focus-effect cleanup, and retained input state   |
| Forms and lists | Keyboard submission, state updates after an async interaction, and FlatList row selection                               |
| Visibility      | Default queries exclude inactive screens. Explicitly selected hidden elements can still receive `fireEvent`.            |
| Storage         | Both native module lookup APIs, cached import-time handles, isolated stateful factories, and timer-backed async storage |
| Native events   | Scoped hardware back and URL callbacks update the rendered UI. Initial and runtime URLs route through React Navigation. |
| Teardown        | RNTL unmount and cleanup run in scope before timers, factories, and subscriptions are discarded.                        |

Run `npm run test:rntl` for the repository integration and
`npm run test:consumer` for the installed RNTL consumer. A separately
developed application, native-device comparison, and additional dependency
combinations are tracked in the
[implementation plan](implementation-plan.md).

The packed consumer installs a private archive in a temporary directory.
Its application suites exercise the standard React Native preset and the
public RNTL resolver, while its loader probes cover the explicit standalone
compatibility paths. The injected transport and native storage factories are
test-controlled. The suite does not establish support for arbitrary
third-party native bindings or device storage.

The binding contract also runs from an installed dependency and a nested
application spec. It verifies both lookup APIs and supported deep paths,
declared eager imports, fresh instances, and cached methods that resolve
against the calling scope.
