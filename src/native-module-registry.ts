export type NativeModuleFactory = () => Record<string, any>;

export class NativeModuleRegistry {
  private instances = new Map<string, Record<string, any>>();
  private factories: Map<string, NativeModuleFactory>;
  private creating = new Set<string>();

  constructor(factories: Record<string, NativeModuleFactory> = {}) {
    this.factories = new Map(Object.entries(factories));
    for (const [name, factory] of this.factories) {
      if (!name || typeof factory !== "function")
        throw new TypeError(`Native module '${name}' needs a factory`);
    }
  }

  has(name: string): boolean {
    return this.factories.has(name);
  }

  names(): Iterable<string> {
    return this.factories.keys();
  }

  get(name: string): Record<string, any> {
    if (!this.has(name)) throw new Error(`Unsupported native module: ${name}`);
    if (!this.instances.has(name)) {
      if (this.creating.has(name))
        throw new Error(`Circular native module initialization: ${name}`);
      this.creating.add(name);
      try {
        const instance = this.factories.get(name)!();

        if (
          instance === null ||
          typeof instance !== "object" ||
          Array.isArray(instance) ||
          typeof instance.then === "function"
        ) {
          throw new TypeError(
            `Native module '${name}' factory must return a synchronous object`,
          );
        }

        this.instances.set(name, instance);
      } finally {
        this.creating.delete(name);
      }
    }

    return this.instances.get(name)!;
  }

  clear() {
    this.instances.clear();
    this.factories.clear();
    this.creating.clear();
  }
}
