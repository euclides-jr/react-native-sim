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
};
```

Run the normal `jest` command. No tsx preload, Node --import flag, or import of
src/register.mjs is needed. The preset supplies resolution, transformation,
environment, and setup hooks. Its transformer owns an explicit Babel 7
configuration and does not inherit application Babel plugins. Flow, arbitrary
dependency transforms, and Metro-equivalent loading are not supported by this
initial profile.

Use the public Jest runtime entry for tracked mounts:

```tsx
import React from "react";
import { Text } from "react-native";
import { mount } from "react-native-sim-prototype/jest/runtime";

test("renders application content", async () => {
  const app = await mount(<Text>Welcome</Text>);
  expect(app.visible("Welcome").type).toBe("Text");
});
```

`createSimulator()` is available from the same entry for explicit native module
factories and import-time specs. The current native-spec pattern still requires
an import inside simulator.run(); milestone 8 moves this orchestration into shared
application setup. Runtime APIs own act; tests await actions and clock controls.

The preset closes tracked simulators after each test, including failed tests and
failed mounts. Explicit close and cleanup are also available. Core source-path
mounts are not registered with this hook; use the public Jest entry. Automatic
cleanup does not reset application-owned module singletons or cancel host I/O.

## Existing Jest projects

Keep ordinary tests in their existing project and apply the simulator preset only
to integration tests. See [the consumer configuration](../fixtures/consumer/jest.config.cjs)
for two projects run by one Jest command. Its ordinary project demonstrates that
normal Jest fake timers continue to work outside the simulator environment.

The preset is a headless integration configuration, not a replacement for every
React Native Jest preset. Do not merge competing resolvers or transformers
implicitly. App-specific setup-file composition and a smaller application render
helper are milestone 8 work. jest.fn, jest.mock, and standard Jest expectations
work in the supported profile. Real navigation remains loaded against bounded
adapters rather than being mocked.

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
queries and richer assertions remain planned for milestone 10.

## Validation and remaining blockers

Run `npm run test:consumer` from the repository root to install the locked copy,
check types, and run the Node inventory plus Jest projects. To rerun Jest after
installation, use `npm test --prefix fixtures/consumer`. The consumer defaults to Jest; its
Node inventory remains available through `npm run test:node --prefix fixtures/consumer`.

The suite checks static TSX loading, synthetic actions, native-stack host selection,
service mocking, delayed API/store/native-module completion, cleanup after an
intentional failing test, and both timer rejection paths. C03/C04/C05 remain
unsupported application features; passing Jest tests do not resolve lists, richer
queries, or ambiguous button labels. General package-root exports, platform-file
selection, and application assets remain in the compatibility inventory.
