import { BackScope } from "./compat/back-handler.ts";
import { LinkScope } from "./compat/linking.ts";
import {
  NativeModuleRegistry,
  type NativeModuleFactory,
} from "./native-module-registry.ts";
import { Scheduler } from "./scheduler.ts";

export type VirtualDeviceOptions = {
  initialURL?: string | null;
  nativeModules?: Record<string, NativeModuleFactory>;
};

export class VirtualDevice {
  readonly back = new BackScope();
  readonly scheduler = new Scheduler();
  readonly links: LinkScope;
  readonly modules: NativeModuleRegistry;

  constructor(options: VirtualDeviceOptions) {
    this.links = new LinkScope(options.initialURL);
    this.modules = new NativeModuleRegistry(options.nativeModules);
  }

  dispose() {
    this.scheduler.clear();
    this.back.clear();
    this.links.clear();
    this.modules.clear();
  }
}
