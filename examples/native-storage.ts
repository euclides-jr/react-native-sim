import { TurboModuleRegistry } from "react-native";
import type { TurboModule } from "react-native";

interface NativeStorage extends TurboModule {
  getItem(key: string): Promise<string | null>;
  setItem(value: string, key: string): void;
}

// Match the import-time lookup used by a Codegen native module spec.
export default TurboModuleRegistry.getEnforcing<NativeStorage>("NativeStorage");
