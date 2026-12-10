import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CatalogScreen, DetailScreen } from "./catalog.tsx";
import type { Routes } from "./catalog.tsx";
import { LoginScreen } from "./login.tsx";
import { AppProviders, useSession } from "./session.tsx";
import type { Services } from "./session.tsx";

const Stack = createNativeStackNavigator<Routes>();

function Navigator() {
  const session = useSession();

  return (
    <NavigationContainer>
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

export function App({ services }: { services: Services }) {
  return (
    <AppProviders services={services}>
      <SafeAreaProvider>
        <Navigator />
      </SafeAreaProvider>
    </AppProviders>
  );
}
