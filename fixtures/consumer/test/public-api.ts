import type {
  Engine,
  LoaderConfiguration,
  NativeModuleFactory,
  SimulationOptions,
} from "react-native-sim-prototype";
import type {
  RenderOptions,
  TestConfiguration,
} from "react-native-sim-prototype/jest/runtime";

// Compile-only consumer contract: these types must resolve from public exports.
export type ConsumerConfiguration = {
  simulation: SimulationOptions;
  engine: Engine;
  factory: NativeModuleFactory;
  loader: LoaderConfiguration;
  render: RenderOptions;
  jest: TestConfiguration;
};
