import React, { useState } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Text, TextInput, Pressable } from "react-native";
import { mount } from "../src/runtime.tsx";
import {
  NavigationContainer,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";

type Routes = { Start: undefined; Form: undefined; Done: { email: string } };

const Stack = createNativeStackNavigator<Routes>();

function Start() {
  const navigation = useNavigation<NativeStackNavigationProp<Routes>>();

  return (
    <Pressable
      accessibilityLabel="Start"
      onPress={() => navigation.navigate("Form")}
    />
  );
}

function Form({ navigation }: NativeStackScreenProps<Routes, "Form">) {
  const [email, setEmail] = useState("");

  return (
    <>
      <TextInput
        accessibilityLabel="Email"
        value={email}
        onChangeText={setEmail}
      />
      <Pressable
        accessibilityLabel="Continue"
        onPress={() => navigation.navigate("Done", { email })}
      />
    </>
  );
}

function Done() {
  const navigation = useNavigation<NativeStackNavigationProp<Routes>>();
  const route = useRoute<NativeStackScreenProps<Routes, "Done">["route"]>();

  return (
    <>
      <Text>{route.params.email}</Text>
      <Pressable
        accessibilityLabel="Back"
        onPress={() => navigation.goBack()}
      />
    </>
  );
}

test("multi-screen flow", async () => {
  const app = await mount(
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Start"
        screenOptions={{ headerShown: false, animation: "none" }}
      >
        <Stack.Screen name="Start" component={Start} />
        <Stack.Screen name="Form" component={Form} />
        <Stack.Screen name="Done" component={Done} />
      </Stack.Navigator>
    </NavigationContainer>,
  );

  try {
    await app.press("Start");
    await app.type("Email", "user@example.com");
    await app.press("Continue");
    assert.equal(app.visible("user@example.com").type, "Text");
    assert.throws(() => app.visible("Continue"));
    await app.press("Back");
    app.visible("Continue");
    assert.throws(() => app.visible("Back"));
    await app.press("Continue");
    assert.equal(app.visible("user@example.com").type, "Text");
  } finally {
    await app.close();
  }
});
