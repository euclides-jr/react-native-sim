import type React from "react";
import { createSimulator as createCoreSimulator } from "../runtime.tsx";
import type { SimulationOptions } from "../simulation.ts";
import { installScheduling } from "../scheduling.ts";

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

export function createSimulator(options: SimulationOptions = {}) {
  const simulator = createCoreSimulator(options);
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

export async function mount(
  element: React.ReactElement,
  options: SimulationOptions = {},
) {
  const simulator = createSimulator(options);

  try {
    return await simulator.mount(element);
  } catch (error) {
    await simulator.close();
    throw error;
  }
}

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
