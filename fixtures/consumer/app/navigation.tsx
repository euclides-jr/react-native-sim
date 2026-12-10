import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";

type Routes = { Profile: undefined; Preview: { name: string } };

const Stack = createNativeStackNavigator<Routes>();

function Profile({ navigation }: NativeStackScreenProps<Routes, "Profile">) {
  const [name, setName] = useState("");

  return (
    <View>
      <Text>Edit profile</Text>
      <TextInput
        accessibilityLabel="Name"
        value={name}
        onChangeText={setName}
      />
      <Pressable
        accessibilityLabel="Preview profile"
        onPress={() => navigation.navigate("Preview", { name })}
      >
        <Text>Preview</Text>
      </Pressable>
    </View>
  );
}

function Preview({
  route,
  navigation,
}: NativeStackScreenProps<Routes, "Preview">) {
  return (
    <View>
      <Text>{`Profile for ${route.params.name}`}</Text>
      <Pressable
        accessibilityLabel="Back to profile form"
        onPress={() => navigation.goBack()}
      >
        <Text>Back</Text>
      </Pressable>
    </View>
  );
}

export function NavigationApp() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: "none",
            gestureEnabled: false,
          }}
        >
          <Stack.Screen name="Profile" component={Profile} />
          <Stack.Screen name="Preview" component={Preview} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
