import { act, cleanup } from "@testing-library/react-native/pure.js";
import { installScheduling } from "../scheduling.ts";
import { SimulationScope, type SimulationOptions } from "../simulation.ts";

export type PlatformOptions = Omit<SimulationOptions, "engine">;

export type VirtualDeviceControls = {
  advanceTime: (milliseconds: number) => Promise<void>;
  back: () => Promise<boolean>;
  deliverURL: (url: string) => Promise<void>;
};

let active = false;

export async function withSimulation<T>(
  options: PlatformOptions,
  exercise: (
    controls: VirtualDeviceControls & { device: VirtualDeviceControls },
  ) => Promise<T>,
): Promise<T> {
  if (active) throw new Error("Run RNTL simulation scopes sequentially");
  const scope = new SimulationScope(options);

  active = true;

  try {
    installScheduling();

    return await scope.run(async () => {
      try {
        const { scheduler, back, links } = scope.device;
        const device: VirtualDeviceControls = {
          async advanceTime(milliseconds) {
            scope.ensureOpen();
            const target = scheduler.now + milliseconds;

            if (milliseconds < 0 || !Number.isFinite(target))
              throw new RangeError("Invalid virtual timer advance");

            for (
              let fired = 0;
              (scheduler.next()?.due ?? Infinity) <= target;
              fired++
            ) {
              if (fired === 1000)
                throw new Error("Virtual timer limit exceeded");
              await act(async () => {
                scope.observe(scheduler.fire());
              });
              scope.checkErrors();
            }

            scheduler.now = target;
          },
          async back() {
            scope.ensureOpen();
            let handled = false;

            await act(async () => {
              handled = back.dispatch();
            });

            return handled;
          },
          async deliverURL(url) {
            scope.ensureOpen();
            await act(async () => {
              try {
                links.dispatch(url, (result) => scope.observe(result));
              } catch (error) {
                scope.observe(Promise.reject(error));
              }
            });
            scope.checkErrors();
          },
        };

        return await exercise({ ...device, device });
      } finally {
        await cleanup();
      }
    });
  } finally {
    scope.dispose();
    active = false;
  }
}
