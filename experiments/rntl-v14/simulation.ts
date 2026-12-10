import { act, cleanup } from "@testing-library/react-native/pure";
import { installScheduling } from "../../src/scheduling.ts";
import {
  SimulationScope,
  type SimulationOptions,
} from "../../src/simulation.ts";

type Options = Omit<SimulationOptions, "engine">;

export async function withSimulation<T>(
  options: Options,
  exercise: (controls: {
    advanceTime: (milliseconds: number) => Promise<void>;
    back: () => Promise<boolean>;
    deliverURL: (url: string) => Promise<void>;
  }) => Promise<T>,
): Promise<T> {
  const scope = new SimulationScope(options);

  installScheduling();
  try {
    return await scope.run(async () => {
      try {
        return await exercise({
          async advanceTime(milliseconds) {
            const target = scope.scheduler.now + milliseconds;

            if (milliseconds < 0 || !Number.isFinite(target))
              throw new RangeError("Invalid virtual timer advance");

            for (
              let fired = 0;
              (scope.scheduler.next()?.due ?? Infinity) <= target;
              fired++
            ) {
              if (fired === 1000)
                throw new Error("Virtual timer limit exceeded");
              await act(async () => {
                scope.observe(scope.scheduler.fire());
              });
              scope.checkErrors();
            }

            scope.scheduler.now = target;
          },
          async back() {
            let handled = false;

            await act(async () => {
              handled = scope.back.dispatch();
            });

            return handled;
          },
          async deliverURL(url) {
            await act(async () => {
              try {
                scope.links.dispatch(url, (result) => scope.observe(result));
              } catch (error) {
                scope.observe(Promise.reject(error));
              }
            });
            scope.checkErrors();
          },
        });
      } finally {
        await cleanup();
      }
    });
  } finally {
    scope.dispose();
  }
}
