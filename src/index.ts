export { mount, createSimulator } from "./runtime.tsx";

export type { SimulationOptions } from "./simulation.ts";

export type { NativeModuleFactory } from "./native-module-registry.ts";

export type { Engine, View } from "./engine.ts";

export type LoaderConfiguration = {
  aliases?: Record<string, string>;
  assets?: (".png" | ".jpg" | ".jpeg" | ".gif" | ".webp")[];
};

export type { AccessibilityState, Query } from "./engine.ts";

export type { WaitOptions } from "./runtime.tsx";
