import React, { useEffect, useRef, useState } from "react";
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
  const [status, setStatus] = useState<{
    phase: "idle" | "requesting" | "saving";
    message: string;
  }>({ phase: "idle", message: "Signed out" });

  const pending = useRef<{
    controller: AbortController;
    saving: boolean;
  } | null>(null);

  useEffect(() => () => pending.current?.controller.abort(), []);

  function cancel() {
    if (!pending.current || pending.current.saving) return;
    pending.current.controller.abort();
    pending.current = null;
    setStatus({ phase: "idle", message: "Sign in cancelled" });
  }

  async function signIn() {
    if (pending.current) return;
    if (!email.includes("@")) {
      setStatus({ phase: "idle", message: "Enter a valid email" });

      return;
    }

    const request = { controller: new AbortController(), saving: false };
    const { signal } = request.controller;

    pending.current = request;
    setStatus({ phase: "requesting", message: "Signing in" });
    try {
      const next = await api.login(email, signal);

      signal.throwIfAborted();

      request.saving = true;
      setStatus({ phase: "saving", message: "Saving session" });
      await store.save(next, signal);
      if (!signal.aborted) setStatus({ phase: "idle", message: "Signed in" });
    } catch (error) {
      if (!signal.aborted)
        setStatus({
          phase: "idle",
          message: error instanceof Error ? error.message : "Sign in failed",
        });
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }

  function submit() {
    void signIn();
  }

  return (
    <View>
      <Text>{status.message}</Text>
      <Text>{session ? `Welcome ${session.email}` : "No session"}</Text>
      <TextInput
        accessibilityLabel="Email"
        testID="email-field"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={submit}
      />
      <Pressable
        accessibilityLabel="Sign in"
        accessibilityRole="button"
        disabled={status.phase !== "idle"}
        onPress={submit}
      >
        <Text>Sign in</Text>
      </Pressable>
      {status.phase === "requesting" && (
        <Pressable accessibilityRole="button" onPress={cancel}>
          <Text>Cancel sign in</Text>
        </Pressable>
      )}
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
