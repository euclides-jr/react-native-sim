import { TurboModuleRegistry, type TurboModule } from "react-native";

export interface Counter extends TurboModule {
  increment(): number;
  read(): number;
}

export default TurboModuleRegistry.getEnforcing<Counter>("BindingCounter");
