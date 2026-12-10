import { act, cleanup } from "@testing-library/react-native/pure.js";
import { installScheduling } from "../scheduling.ts";
import { SimulationScope, type SimulationOptions } from "../simulation.ts";

export type PlatformOptions = Omit<SimulationOptions, "engine">;

let active = false;

export async function withSimulation<T>(
  options: PlatformOptions,
  exercise: (controls: {
    advanceTime: (milliseconds: number) => Promise<void>;
    back: () => Promise<boolean>;
    deliverURL: (url: string) => Promise<void>;
  }) => Promise<T>,
): Promise<T> {
  if (active) throw new Error("Run RNTL simulation scopes sequentially");
  const scope = new SimulationScope(options);

  active = true;

  try {
    installScheduling();

    return await scope.run(async () => {
      try {
        return await exercise({
          async advanceTime(milliseconds) {
            scope.ensureOpen();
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
            scope.ensureOpen();
            let handled = false;

            await act(async () => {
              handled = scope.back.dispatch();
            });

            return handled;
          },
          async deliverURL(url) {
            scope.ensureOpen();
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
    active = false;
  }
}
