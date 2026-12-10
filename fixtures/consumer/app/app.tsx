import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import type { LinkingOptions } from "@react-navigation/native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CatalogScreen, DetailScreen } from "./catalog.tsx";
import type { Routes } from "./catalog.tsx";
import { LoginScreen } from "./login.tsx";
import { AppProviders, useServices, useSession } from "./session.tsx";
import type { Services } from "./session.tsx";

const Stack = createNativeStackNavigator<Routes>();

const linking: LinkingOptions<Routes> = {
  prefixes: ["sim-catalog://"],
  config: {
    initialRouteName: "Catalog",
    screens: { Catalog: "catalog", Detail: "item/:id/:title" },
  },
};

function Navigator() {
  const session = useSession();

  return (
    <NavigationContainer linking={session ? linking : undefined}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: "none",
          gestureEnabled: false,
        }}
      >
        {session ? (
          <>
            <Stack.Screen name="Catalog" component={CatalogScreen} />
            <Stack.Screen name="Detail" component={DetailScreen} />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function RestoreSession() {
  const { store } = useServices();
  const [status, setStatus] = useState<"restoring" | "ready" | "failed">(
    "restoring",
  );

  useEffect(() => {
    const request = new AbortController();

    void store.restore(request.signal).then(
      () => {
        if (!request.signal.aborted) setStatus("ready");
      },
      () => {
        if (!request.signal.aborted) setStatus("failed");
      },
    );

    return () => request.abort();
  }, [store]);

  if (status === "restoring") return <Text>Restoring session</Text>;
  if (status === "failed") return <Text>Could not restore session</Text>;

  return <Navigator />;
}

export function App({ services }: { services: Services }) {
  return (
    <AppProviders services={services}>
      <SafeAreaProvider>
        <RestoreSession />
      </SafeAreaProvider>
    </AppProviders>
  );
}
