import { AsyncLocalStorage } from "node:async_hooks";
import type { SimulationScope } from "./simulation.ts";

export const simulationContext = new AsyncLocalStorage<SimulationScope>();

export function requireSimulation(): SimulationScope {
  const scope = simulationContext.getStore();

  if (!scope)
    throw new Error(
      "Native modules require an active simulation; import native specs inside withSimulation() or createSimulator().run()",
    );
  scope.ensureOpen();

  return scope;
}
