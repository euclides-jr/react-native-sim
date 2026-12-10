import { requireSimulation, simulationContext } from "../context.ts";
import { hasDeclaredNativeModule } from "../native-module-imports.ts";

const handles = new Map<string, object>();

function moduleHandle(name: string): any {
  if (!handles.has(name)) {
    handles.set(
      name,
      new Proxy(Object.create(null), {
        get(_target, key) {
          if (key === Symbol.toStringTag) return "SimulatedNativeModule";
          if (typeof key !== "string") return undefined;
          const instance = requireSimulation().modules.get(name);

          if (!Object.hasOwn(instance, key))
            throw new Error(
              `Unsupported native method or constant: ${name}.${key}`,
            );
          const value = instance[key];

          if (typeof value !== "function") return value;

          // Resolve again at call time so cached imports cannot bind another app's instance.
          return (...args: unknown[]) => {
            const current = requireSimulation().modules.get(name);

            if (
              !Object.hasOwn(current, key) ||
              typeof current[key] !== "function"
            )
              throw new Error(`Unsupported native method: ${name}.${key}`);

            return current[key](...args);
          };
        },
        set() {
          throw new Error(
            "Register native modules through simulation options, not by mutating NativeModules",
          );
        },
      }),
    );
  }

  return handles.get(name);
}

export const NativeModules = new Proxy(Object.create(null), {
  get(_target, key) {
    if (key === Symbol.toStringTag) return "NativeModules";
    if (typeof key !== "string") return undefined;
    if (!get(key)) throw new Error(`Unsupported native module: ${key}`);

    return moduleHandle(key);
  },
  set() {
    throw new Error(
      "Register native modules through simulation options, not by mutating NativeModules",
    );
  },
});

function get<T extends object>(name: string): T | null {
  if (!simulationContext.getStore()) {
    const declared = hasDeclaredNativeModule(name);

    if (declared !== undefined)
      return declared ? (moduleHandle(name) as T) : null;
  }

  const scope = requireSimulation();

  if (!scope.modules.has(name)) return null;
  scope.modules.get(name);

  return moduleHandle(name) as T;
}

export const TurboModuleRegistry = {
  get,
  getEnforcing<T extends object>(name: string): T {
    const module = get<T>(name);

    if (!module) throw new Error(`Unsupported native module: ${name}`);

    return module;
  },
};
