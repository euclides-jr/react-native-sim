import React from "react";
import { createSimulator as createCoreSimulator } from "../runtime.tsx";
import type { SimulationOptions } from "../simulation.ts";
import { installScheduling } from "../scheduling.ts";
import { declareNativeModuleImports } from "../native-module-imports.ts";
import { NativeModuleRegistry } from "../native-module-registry.ts";

const runtimeKey = Symbol.for("react-native-sim.jest.runtime");
const environment = globalThis as typeof globalThis & {
  [key: symbol]: unknown;
};

if (environment[runtimeKey]) {
  throw new Error(
    "Reloading react-native-sim through Jest module reset/isolation is unsupported. Keep the simulator and React modules shared within a test file; use fresh tests or workers for isolation.",
  );
}

environment[runtimeKey] = true;
installScheduling();

type Simulator = ReturnType<typeof createCoreSimulator>;

const simulators = new Set<Simulator>();

export type RenderOptions = SimulationOptions & {
  wrapper?: React.ComponentType<{ children: React.ReactNode }>;
};

export type TestConfiguration = Pick<
  RenderOptions,
  "nativeModules" | "wrapper"
>;

let defaults: TestConfiguration = {};

export function configure(options: TestConfiguration) {
  if (simulators.size)
    throw new Error("Configure the Jest runtime before creating simulations");

  // Validate registrations without instantiating any module during bootstrap.
  new NativeModuleRegistry(options.nativeModules);
  defaults = { ...options, nativeModules: { ...options.nativeModules } };
  declareNativeModuleImports(Object.keys(defaults.nativeModules!));
}

export function createSimulator(options: SimulationOptions = {}) {
  const simulator = createCoreSimulator({
    ...options,
    nativeModules: { ...defaults.nativeModules, ...options.nativeModules },
  });
  const close = simulator.close;

  simulator.close = async () => {
    try {
      await close();
    } finally {
      simulators.delete(simulator);
    }
  };

  simulators.add(simulator);

  return simulator;
}

export async function render(
  element: React.ReactElement,
  options: RenderOptions = {},
) {
  const simulator = createSimulator(options);
  const Wrapper = options.wrapper ?? defaults.wrapper;

  try {
    return await simulator.mount(
      Wrapper ? React.createElement(Wrapper, { children: element }) : element,
    );
  } catch (error) {
    await simulator.close();
    throw error;
  }
}

export const mount = render;

export async function cleanup() {
  const errors: unknown[] = [];

  for (const simulator of [...simulators]) {
    try {
      await simulator.close();
    } catch (error) {
      errors.push(error);
    }
  }

  if (errors.length)
    throw new AggregateError(errors, "Simulator cleanup failed");
}
