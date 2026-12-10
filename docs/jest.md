# Jest integration

The initial supported consumer configuration uses Jest 30.5.2, Babel 7, React
19.1.0, and the dependencies in the consumer lockfile. Tests run in Jest's Node
environment with CommonJS execution after transformation; application TS/TSX and
ES module syntax are transformed. Native Jest ESM execution is not established.

## Configuration

Install Jest alongside the simulator as development dependencies. Opt in for a
test project using a CommonJS Jest configuration:

```js
module.exports = {
  preset: "react-native-sim-prototype/jest",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
};
```

Run the normal `jest` command. No tsx preload, Node --import flag, or import of
the public Node register entry is needed. The preset supplies resolution, transformation,
environment, and setup hooks. Its transformer owns an explicit Babel 7
configuration and does not inherit application Babel plugins. The shared [loading contract](loading.md) adds explicit aliases, application assets,
iOS extension selection, and package entry rules. Flow, arbitrary dependency
transforms, and Metro-equivalent loading remain unsupported.

For application-native specs, declare factories once in jest.setup.ts before test
files import the application. No factories are supplied automatically:

```ts
import { configure } from "react-native-sim-prototype/jest/runtime";

configure({
  nativeModules: {
    SessionStorage: () => {
      const values = new Map<string, string>();
      return {
        async setItem(key: string, value: string) {
          values.set(key, value);
        },
      };
    },
  },
});
```

If the application needs no shared adapters or wrapper, the setup file is optional.
Jest appends application setupFilesAfterEnv to the preset's cleanup hook; the
consumer tests verify both execute. Use the public render entry for tracked mounts:

```tsx
import React from "react";
import { Text } from "react-native";
import { render } from "react-native-sim-prototype/jest/runtime";

test("renders application content", async () => {
  const app = await render(<Text>Welcome</Text>);
  expect(app.visible("Welcome")).toBeDefined();
});
```

`render(element, { wrapper?, nativeModules?, engine? })` accepts a provider wrapper
and per-render adapter overrides. `configure({ wrapper?, nativeModules? })` replaces
the shared defaults and must run before creating simulations. Each render merges
its native factories over the defaults and owns fresh instances. A render-specific
wrapper replaces the default wrapper; it does not add a second render. mount is
an alias for render. createSimulator remains available for advanced lifetime tests.
Runtime APIs own act; tests await actions and clock controls.

Configured module names permit static TurboModuleRegistry/NativeModules lookup
before a mount. Only handles are returned: factories stay lazy, and reading any
method or constant still requires an active simulation. Missing required names
fail; optional get returns null. A live or closed scope never falls back to
bootstrap declarations. Packages that call native methods or capture constants
during evaluation still need deferred imports inside createSimulator().run(); put
that exceptional setup in a shared app helper. Configuration does not re-evaluate
cached JavaScript constants or provide a native runtime.

The [navigation example](../fixtures/consumer/jest/navigation.test.tsx) needs only
the preset and a small renderNavigation() helper. It exercises real React Navigation
without any engine inspection or native module registration:

```tsx
test("previews a profile", async () => {
  const app = await renderNavigation();
  await app.type("Name", "Ada");
  await app.press("Preview profile");
  expect(app.visible("Profile for Ada")).toBeDefined();
  await app.press("Back to profile form");
  expect(app.visible("Edit profile")).toBeDefined();
});
```

The app owns its navigation and safe-area providers. The helper is just
`return render(<NavigationApp />)`, with normal static imports. Automatic cleanup
comes from the preset. The full catalog/sign-in app retains its separately tracked
compatibility blockers.

The [shared consumer helper](../fixtures/consumer/jest/render-app.tsx) statically
imports LoginApp and builds its ordinary services/providers. Its
[application tests](../fixtures/consumer/jest/login.test.tsx) call renderLogin(),
await actions, and use Jest expect without manual scope, imports, or cleanup.
Simulator engine, native-view selection, failure-lifecycle, and service-mock
contracts live in the repository
[test/jest suite](../test/jest/navigation.test.tsx), run with `npm run test:jest`.
They are simulator-maintainer tests, not part of consumer setup. The consumer
fixture contains application tests and separate installation/loading probes.

The preset closes tracked simulators after each test, including failed tests and
failed mounts. Explicit close and cleanup are also available. Core source-path
mounts are not registered with this hook; use the public Jest entry. Automatic
cleanup does not reset application-owned module singletons or cancel host I/O.

## Existing Jest projects

Keep ordinary tests in their existing project and apply the simulator preset only
to integration tests. See [the consumer configuration](../fixtures/consumer/jest.config.cjs)
for three projects run by one Jest command. The ordinary Node project and a real
react-native 0.80.2 Jest preset project retain their own setup and fake timers.

The preset is a headless integration configuration, not a replacement for every
React Native Jest preset. Do not merge competing resolvers or transformers
implicitly. Keep the existing RN configuration as a project, and add an integration
project with the simulator preset and shared setup. For example, a previous
`module.exports = existingRNConfig` becomes:

```js
module.exports = {
  projects: [
    { ...existingRNConfig, testMatch: ["<rootDir>/unit/**/*.test.tsx"] },
    {
      preset: "react-native-sim-prototype/jest",
      setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
      testMatch: ["<rootDir>/integration/**/*.test.tsx"],
    },
  ],
};
```

Preserve the RN project's existing transforms and setup files; only adjust test
selection to avoid running a test in both environments. Do not copy its blanket
native mocks into the simulator project. The consumer's RN preset tests execute
separately as coexistence evidence, not as simulator-native behavior. jest.fn,
jest.mock, and standard Jest expectations work in the supported profile. Real
navigation remains loaded against bounded adapters rather than being mocked.

## Timers and module isolation

Jest real-timer mode retains real host timers outside application scope. App timers
use the simulator queue; advance them with app.advanceTime() or bounded
app.runAllTimers(). Both modern and legacy jest.useFakeTimers() reject with this
guidance. Globally enabling Jest fake timers for a simulator project also rejects.
Calling jest.useRealTimers() preserves the simulator's context-aware wrappers.

Each Jest test file has a fresh runtime/environment; multiple workers are tested.
Per-test native module and timer state belongs to tracked simulations. Re-evaluating
the simulator via jest.resetModules() or jest.isolateModules() rejects when the
public runtime is reimported, rather than silently creating a second React/timer
context. Keep resetModules disabled and do not reload renderer modules mid-test.
Mock application services through normal Jest mocks or provider injection.

## RNTL interoperability boundary

Source inspection of the published @testing-library/react-native 13.3.3 package
found that build/render-act.js invokes react-test-renderer.create(), while its
render results and matchers such as toBeOnTheScreen rely on that renderer's tree
and RNTL's own screen registry. This simulator uses test-renderer 1.1.0 and exposes
serializable snapshot query results. They are different renderer/result contracts.

This integration reuses Jest assertions, mocks, hooks, and configuration. It does
not claim direct support for RNTL render, screen, userEvent, or its host-element
matchers. Do not render the application a second time with RNTL or register a
snapshot in its screen registry to imply compatibility. A future adapter must
prove each supported query/matcher contract against one owned mount. Familiar
queries and assertions are documented in the
[runtime query contract](compatibility.md#queries-and-async-observation).

## Validation and remaining blockers

Run `npm run test:consumer` from the repository root to install the locked copy,
check types, and run the Node inventory plus Jest projects. To rerun Jest after
installation, use `npm test --prefix fixtures/consumer`. The consumer defaults to Jest; its
Node inventory remains available through `npm run test:node --prefix fixtures/consumer`.

The internal Jest suite checks static TSX loading, synthetic actions, native-stack
host selection, service mocking, delayed API/store/native-module completion, cleanup
after an intentional failing test, and timer rejection paths. `npm run check` runs
it alongside the installed consumer. Consumer tests need no engine instrumentation
or manual simulation scopes. Role/name and test ID queries exercise sign-in against the original markup.
The full application entry still requires list support (C03). Public package-root exports, iOS platform-file selection, and configured
application assets now have passing consumer regressions.
