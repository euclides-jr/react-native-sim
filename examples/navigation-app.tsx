import React, { createContext, useCallback, useContext, useState } from "react";
import { Text, TextInput, Pressable } from "react-native";
import {
  NavigationContainer,
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
  useSafeAreaFrame,
  type Metrics,
} from "react-native-safe-area-context";

type Routes = { Start: undefined; Form: undefined; Done: { email: string } };

const Stack = createNativeStackNavigator<Routes>();
const LifecycleContext = createContext<((event: string) => void) | undefined>(
  undefined,
);

function ScreenBody({ children }: { children: React.ReactNode }) {
  const route = useRoute();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const onLifecycle = useContext(LifecycleContext);

  useFocusEffect(
    useCallback(() => {
      onLifecycle?.(`${route.name}:effect`);

      return () => {
        onLifecycle?.(`${route.name}:cleanup`);
      };
    }, [onLifecycle, route.name]),
  );

  return (
    <SafeAreaView accessibilityLabel={`${route.name} screen`}>
      <Text>{`${route.name} ${focused ? "focused" : "blurred"}`}</Text>
      <Text>{`Insets ${insets.top}/${insets.bottom}; frame ${frame.width}x${frame.height}`}</Text>
      {children}
    </SafeAreaView>
  );
}

function Start() {
  const navigation = useNavigation<NativeStackNavigationProp<Routes>>();

  return (
    <ScreenBody>
      <Pressable
        accessibilityLabel="Start"
        onPress={() => navigation.navigate("Form")}
      />
    </ScreenBody>
  );
}

function Form({ navigation }: NativeStackScreenProps<Routes, "Form">) {
  const [email, setEmail] = useState("");

  return (
    <ScreenBody>
      <TextInput
        accessibilityLabel="Email"
        value={email}
        onChangeText={setEmail}
      />
      <Pressable
        accessibilityLabel="Continue"
        onPress={() => navigation.navigate("Done", { email })}
      />
    </ScreenBody>
  );
}

function Done() {
  const navigation = useNavigation<NativeStackNavigationProp<Routes>>();
  const route = useRoute<NativeStackScreenProps<Routes, "Done">["route"]>();

  return (
    <ScreenBody>
      <Text>{route.params.email}</Text>
      <Pressable
        accessibilityLabel="Back"
        onPress={() => navigation.goBack()}
      />
    </ScreenBody>
  );
}

export function NavigationApp({
  onLifecycle,
  initialMetrics,
}: {
  onLifecycle?: (event: string) => void;
  initialMetrics?: Metrics;
}) {
  return (
    <LifecycleContext.Provider value={onLifecycle}>
      <SafeAreaProvider
        initialMetrics={initialMetrics}
        accessibilityLabel="Application safe area"
      >
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Start"
            screenOptions={{
              headerShown: false,
              animation: "none",
              gestureEnabled: false,
            }}
            screenListeners={({ route }) => ({
              focus: () => {
                onLifecycle?.(`${route.name}:focus`);
              },
              blur: () => {
                onLifecycle?.(`${route.name}:blur`);
              },
            })}
          >
            <Stack.Screen name="Start" component={Start} />
            <Stack.Screen name="Form" component={Form} />
            <Stack.Screen name="Done" component={Done} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </LifecycleContext.Provider>
  );
}
