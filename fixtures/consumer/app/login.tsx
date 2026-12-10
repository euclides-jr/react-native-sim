import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProviders, useServices, useSession } from "./session.tsx";
import type { Services } from "./session.tsx";

const Stack = createNativeStackNavigator<{ Login: undefined }>();

export function LoginScreen() {
  const { api, store } = useServices();
  const session = useSession();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("Signed out");

  async function signIn() {
    if (!email.includes("@")) {
      setStatus("Enter a valid email");

      return;
    }

    setStatus("Signing in");
    try {
      await store.save(await api.login(email));
      setStatus("Signed in");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Sign in failed");
    }
  }

  return (
    <View>
      <Text>{status}</Text>
      <Text>{session ? `Welcome ${session.email}` : "No session"}</Text>
      <TextInput
        accessibilityLabel="Email"
        testID="email-field"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={signIn}
      />
      <Pressable
        accessibilityLabel="Sign in"
        accessibilityRole="button"
        disabled={status === "Signing in"}
        onPress={signIn}
      >
        <Text>Sign in</Text>
      </Pressable>
    </View>
  );
}

// A standalone screen entry, sharing the full application's services and UI.
export function LoginApp({ services }: { services: Services }) {
  return (
    <AppProviders services={services}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: "none",
              gestureEnabled: false,
            }}
          >
            <Stack.Screen name="Login" component={LoginScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </AppProviders>
  );
}
