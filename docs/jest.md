# Jest setup

Use the standard React Native Jest preset with RNTL v14. Keep a single installed
React and test-renderer. The repository's [Jest project](../experiments/rntl-v14/jest.config.cjs)
includes the RN Babel preset and transform allowlist needed by the tested
React Navigation, Screens, and Safe Area packages.

Run the RNTL suite with `npm run test:rntl`. To run just the platform
integration, pass `--selectProjects minimal` to that command.

## First scoped test

Use the React Native preset and the [packed consumer's resolver](../fixtures/consumer/rntl-resolver.cjs). Add
`react-native-sim-prototype` to the transform allowlist along with navigation
dependencies. Install RNTL v14, then import the public `withSimulation` entry
and RNTL's `pure` entry so cleanup runs inside the active scope. The example
uses the repository's native storage fixture.

```tsx
import { expect, jest, test } from "@jest/globals";
import { toBeVisible } from "@testing-library/react-native/matchers.js";
import {
  render,
  screen,
  userEvent,
} from "@testing-library/react-native/pure.js";
import { withSimulation } from "react-native-sim-prototype";
import type * as StorageExample from "../../examples/native-module-app.tsx";

expect.extend({ toBeVisible });

test("loads a value from the platform", async () => {
  await withSimulation(
    {
      nativeModules: {
        NativeStorage: () => ({
          getItem: async () => "saved value",
        }),
      },
    },
    async ({ advanceTime }) => {
      const { NativeModuleApp } = jest.requireActual<typeof StorageExample>(
        "../../examples/native-module-app.tsx",
      );

      await render(<NativeModuleApp />);
      const user = userEvent.setup({ advanceTimers: advanceTime });

      await user.press(screen.getByLabelText("Load"));
      expect(screen.getByText("saved value")).toBeVisible();
    },
  );
});
```

Import Codegen-style specs inside the scope when they resolve a native module
during evaluation, or declare eager native specs in setup as described in
[Module resolution](loading.md). Package-level JavaScript caches retain their regular
lifetime. Native handles resolve instances in the active scope at call time.

## Timing and teardown

RNTL owns the render root and applies React's `act()` around UI updates.
The scope runs rendering, interaction, timer delivery, and RNTL cleanup in
one async context. Always await these operations and run scopes sequentially
inside each Jest environment because RNTL shares `screen` and its cleanup
queue there.

Load RNTL before installing the scoped scheduler so it can capture host timers
for internal polling and microtask flushing. Connect `userEvent.setup` to
`advanceTime`, and advance asynchronous application work explicitly.
Use Jest real-timer mode with the scoped scheduler.
