import { simulationContext } from "./context.ts";
import { LinkScope } from "./compat/linking.ts";
import { BackScope } from "./compat/back-handler.ts";
import { Scheduler } from "./scheduler.ts";
import {
  NativeModuleRegistry,
  type NativeModuleFactory,
} from "./native-module-registry.ts";
import type { Engine } from "./engine.ts";

export type SimulationOptions = {
  engine?: Engine;
  initialURL?: string | null;
  nativeModules?: Record<string, NativeModuleFactory>;
};

export class SimulationScope {
  readonly back = new BackScope();
  readonly scheduler = new Scheduler();
  readonly modules: NativeModuleRegistry;
  readonly links: LinkScope;
  private closed = false;
  private errors: unknown[] = [];

  constructor(options: SimulationOptions = {}) {
    this.links = new LinkScope(options.initialURL);
    this.modules = new NativeModuleRegistry(options.nativeModules);
  }

  ensureOpen() {
    if (this.closed) throw new Error("App is closed");
  }

  run<T>(callback: () => T): T {
    this.ensureOpen();

    return simulationContext.run(this, () => this.back.run(callback));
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
    this.scheduler.clear();
    this.back.clear();
    this.links.clear();
    this.modules.clear();
    this.errors = [];
  }
}
