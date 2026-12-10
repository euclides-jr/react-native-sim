import { AsyncLocalStorage } from "node:async_hooks";
import type { SimulationScope } from "./simulation.ts";

export const simulationContext = new AsyncLocalStorage<SimulationScope>();

export function requireSimulation(): SimulationScope {
  const scope = simulationContext.getStore();

  if (!scope)
    throw new Error(
      "Native modules require an active simulation; use createSimulator().run() for import-time lookups",
    );
  scope.ensureOpen();

  return scope;
}
