import { requireSimulation, simulationContext } from "../context.ts";
import { hasDeclaredNativeModule } from "../native-module-imports.ts";

const handles = new Map<string, object>();

export function createModuleHandle(
  name: string,
  resolve: () => Record<string, any> | undefined,
  resolvePreset?: () => Record<string, any>,
): object {
  const currentInstance = () => resolve() ?? resolvePreset!();

  const handle: object = new Proxy(Object.create(null), {
    get(_target, key) {
      if (!resolvePreset && key === Symbol.toStringTag)
        return "SimulatedNativeModule";
      if (!resolvePreset && typeof key !== "string") return undefined;
      const scoped = resolve();
      const instance = scoped ?? resolvePreset!();

      if (scoped && key === Symbol.toStringTag) return "SimulatedNativeModule";
      if (scoped && typeof key !== "string") return undefined;
      if (scoped && !Object.hasOwn(instance, key))
        throw new Error(
          `Unsupported native method or constant: ${name}.${String(key)}`,
        );
      const value = Reflect.get(instance, key);

      if (typeof value !== "function") return value;

      function resolveMethod() {
        const active = resolve();

        if (active && !Object.hasOwn(active, key))
          throw new Error(`Unsupported native method: ${name}.${String(key)}`);

        const current = active ?? resolvePreset!();
        const method = Reflect.get(current, key);

        if (typeof method !== "function")
          throw new Error(`Unsupported native method: ${name}.${String(key)}`);

        return { current, method };
      }

      // Resolve again at call time so cached imports cannot bind another app's instance.
      const call = (...args: unknown[]) => {
        const { current, method } = resolveMethod();

        return Reflect.apply(method, current, args);
      };

      if (!resolvePreset || Reflect.get(value, "_isMockFunction") !== true)
        return call;

      const mockCall = new Proxy(call, {
        get(_target, property) {
          const { method } = resolveMethod();

          const control = Reflect.get(method, property);

          if (
            typeof property !== "string" ||
            !(
              property.startsWith("mock") ||
              property === "withImplementation" ||
              property === "getMockImplementation" ||
              property === "getMockName"
            ) ||
            typeof control !== "function"
          )
            return control;

          return (...args: unknown[]) => {
            const { method: activeMethod } = resolveMethod();
            const activeControl = Reflect.get(activeMethod, property);
            const result = Reflect.apply(activeControl, activeMethod, args);

            return result === activeMethod ? mockCall : result;
          };
        },
      });

      return mockCall;
    },
    has(_target, key) {
      if (!resolvePreset) return false;
      const scoped = resolve();

      return scoped
        ? Object.hasOwn(scoped, key)
        : Reflect.has(resolvePreset(), key);
    },
    ownKeys() {
      return resolvePreset ? Reflect.ownKeys(currentInstance()) : [];
    },
    getOwnPropertyDescriptor(_target, key) {
      if (!resolvePreset) return undefined;
      const descriptor = Reflect.getOwnPropertyDescriptor(
        currentInstance(),
        key,
      );

      if (!descriptor) return undefined;

      return {
        configurable: true,
        enumerable: descriptor.enumerable ?? false,
        get: () => Reflect.get(handle, key),
      };
    },
    defineProperty() {
      return false;
    },
    deleteProperty() {
      return false;
    },
    preventExtensions() {
      return false;
    },
    set() {
      throw new Error(
        "Register native modules through simulation options, not by mutating NativeModules",
      );
    },
  });

  return handle;
}

function moduleHandle(name: string): object {
  if (!handles.has(name))
    handles.set(
      name,
      createModuleHandle(name, () =>
        requireSimulation().device.modules.get(name),
      ),
    );

  return handles.get(name)!;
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

  if (!scope.device.modules.has(name)) return null;
  scope.device.modules.get(name);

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
