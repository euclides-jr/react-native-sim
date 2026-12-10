import React, { useState } from "react";
import { Pressable, Text } from "react-native";
import NativeStorage from "./native-storage.ts";

export function NativeModuleApp() {
  const [value, setValue] = useState("ready");

  return (
    <>
      <Text>{value}</Text>
      <Pressable
        accessibilityLabel="Load"
        onPress={async () => {
          setValue("loading");
          setValue((await NativeStorage.getItem("name")) ?? "empty");
        }}
      />
      <Pressable
        accessibilityLabel="Save"
        onPress={() => NativeStorage.setItem("saved", "name")}
      />
    </>
  );
}
