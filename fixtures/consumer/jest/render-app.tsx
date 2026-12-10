import React from "react";
import { jest } from "@jest/globals";
import { render } from "@testing-library/react-native/pure.js";
import {
  withSimulation,
  type PlatformOptions,
} from "react-native-sim-prototype";
import type * as Catalog from "../app/app.tsx";
import type * as Login from "../app/login.tsx";
import type * as Session from "../app/session.tsx";
import type { Transport } from "../app/session.tsx";
import { SafeAreaFixture } from "./safe-area.tsx";

function storage() {
  const values = new Map<string, string>();

  return {
    async getItem(key: string) {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}

type Exercise<T> = Parameters<typeof withSimulation<T>>[1];

type RenderResult = Awaited<ReturnType<typeof render>>;

export function withApp<T>(
  kind: "login" | "catalog",
  transport: Transport | undefined,
  options: PlatformOptions,
  exercise: (
    controls: Parameters<Exercise<T>>[0],
    result: RenderResult,
  ) => Promise<T>,
) {
  return withSimulation(
    {
      ...options,
      nativeModules: { SessionStorage: storage, ...options.nativeModules },
    },
    async (controls) => {
      const { createServices } =
        jest.requireActual<typeof Session>("../app/session.tsx");
      const services = createServices(transport);

      if (kind === "catalog") {
        const { App } = jest.requireActual<typeof Catalog>("../app/app.tsx");

        return exercise(
          controls,
          await render(<App services={services} />, {
            wrapper: SafeAreaFixture,
          }),
        );
      }

      const { LoginApp } = jest.requireActual<typeof Login>("../app/login.tsx");

      return exercise(
        controls,
        await render(<LoginApp services={services} />, {
          wrapper: SafeAreaFixture,
        }),
      );
    },
  );
}
