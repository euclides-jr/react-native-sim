import React, { createContext, useContext, useSyncExternalStore } from "react";
import { TurboModuleRegistry } from "react-native";
import type { TurboModule } from "react-native";
import { apiHost } from "./api-host.ts";

interface SessionStorage extends TurboModule {
  setItem(key: string, value: string): Promise<void>;
}

const storage =
  TurboModuleRegistry.getEnforcing<SessionStorage>("SessionStorage");

export type Session = { email: string; token: string };

export type Transport = (
  url: string,
  options: { method: string; body: string },
) => Promise<Pick<Response, "ok" | "json">>;

export function createApi(transport: Transport = fetch) {
  return {
    async login(email: string): Promise<Session> {
      const response = await transport(apiHost, {
        method: "POST",
        body: JSON.stringify({ email }),
      });

      if (!response.ok) throw new Error("Sign in failed");

      const result = await response.json();

      if (typeof result.token !== "string") throw new Error("Invalid session");

      return { email, token: result.token };
    },
  };
}

export function createSessionStore() {
  let session: Session | null = null;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => session,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    async save(next: Session) {
      await storage.setItem("session", JSON.stringify(next));
      session = next;
      listeners.forEach((listener) => listener());
    },
  };
}

export function createServices(transport?: Transport) {
  return { api: createApi(transport), store: createSessionStore() };
}

export type Services = ReturnType<typeof createServices>;

const ServicesContext = createContext<Services | null>(null);

export function AppProviders({
  services,
  children,
}: {
  services: Services;
  children: React.ReactNode;
}) {
  return (
    <ServicesContext.Provider value={services}>
      {children}
    </ServicesContext.Provider>
  );
}

export function useServices() {
  const services = useContext(ServicesContext);

  if (!services) throw new Error("Missing application services");

  return services;
}

export function useSession() {
  const { store } = useServices();

  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
