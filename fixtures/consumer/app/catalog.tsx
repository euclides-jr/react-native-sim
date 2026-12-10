import React from "react";
import { FlatList, Pressable, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type Routes = {
  Login: undefined;
  Catalog: undefined;
  Detail: { id: string; title: string };
};

const items = [{ id: "one", title: "First item" }];

export function CatalogScreen({
  navigation,
}: NativeStackScreenProps<Routes, "Catalog">) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable
          accessibilityLabel={item.title}
          accessibilityRole="button"
          onPress={() => navigation.navigate("Detail", item)}
        >
          <Text>{item.title}</Text>
        </Pressable>
      )}
    />
  );
}

export function DetailScreen({
  route,
}: NativeStackScreenProps<Routes, "Detail">) {
  return <Text>{`Details for ${route.params.title}`}</Text>;
}
