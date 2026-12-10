import React from "react";
import { expect, test } from "@jest/globals";
import { NativeModules, Text, TurboModuleRegistry } from "react-native";
import { render, screen } from "@testing-library/react-native/pure";
import { toBeVisible } from "@testing-library/react-native/matchers";
import { withSimulation } from "../../src/index.ts";

expect.extend({ toBeVisible });

test("an active scope does not change standard React Native native module lookup", async () => {
  await withSimulation(
    {
      nativeModules: { ExperimentModule: () => ({ value: "simulated" }) },
    },
    async () => {
      expect(TurboModuleRegistry.get("ExperimentModule")).toBeNull();
      expect(NativeModules.ExperimentModule).toBeUndefined();
      await render(<Text>Standard components</Text>);
      expect(screen.getByText("Standard components")).toBeVisible();
    },
  );
});
