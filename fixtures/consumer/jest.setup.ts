import { configure } from "react-native-sim-prototype/jest/runtime";

configure({
  nativeModules: {
    SessionStorage: () => {
      const values = new Map<string, string>();

      return {
        async setItem(key: string, value: string) {
          values.set(key, value);
        },
      };
    },
  },
});
