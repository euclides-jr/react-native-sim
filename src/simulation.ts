import { simulationContext } from "./context.ts";
import type { Engine } from "./engine.ts";
import { VirtualDevice, type VirtualDeviceOptions } from "./virtual-device.ts";

export type SimulationOptions = VirtualDeviceOptions & { engine?: Engine };

export class SimulationScope {
  readonly device: VirtualDevice;
  private closed = false;
  private errors: unknown[] = [];

  constructor(options: SimulationOptions = {}) {
    this.device = new VirtualDevice(options);
  }

  ensureOpen() {
    if (this.closed) throw new Error("App is closed");
  }

  run<T>(callback: () => T): T {
    this.ensureOpen();

    return simulationContext.run(this, () => this.device.back.run(callback));
  }

  observe(result: unknown): void {
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      Promise.resolve(result).catch((error) => {
        if (!this.closed) this.errors.push(error);
      });
    }
  }

  checkErrors() {
    if (this.errors.length) throw this.errors.shift();
  }

  dispose() {
    this.closed = true;
    this.device.dispose();
    this.errors = [];
  }
}
