import React from "react";
import type { FlatListProps } from "react-native";

type Props<Item> = Pick<
  FlatListProps<Item>,
  | "data"
  | "renderItem"
  | "keyExtractor"
  | "testID"
  | "accessibilityLabel"
  | "accessibilityRole"
  | "accessibilityElementsHidden"
  | "aria-hidden"
  | "style"
>;

const supported = new Set([
  "data",
  "renderItem",
  "keyExtractor",
  "testID",
  "accessibilityLabel",
  "accessibilityRole",
  "accessibilityElementsHidden",
  "aria-hidden",
  "style",
]);

function unsupported(operation: string): never {
  throw new Error(`Unsupported simulated FlatList operation: ${operation}`);
}

function defaultKey<Item>(item: Item, index: number) {
  const record = item as { key?: string | number; id?: string | number } | null;

  return String(record?.key ?? record?.id ?? index);
}

export function FlatList<Item>(props: Props<Item>) {
  for (const [name, value] of Object.entries(props)) {
    if (value != null && !supported.has(name)) unsupported(name);
  }

  const { data, renderItem, keyExtractor = defaultKey, ...hostProps } = props;
  const length = data?.length ?? 0;

  if (!Number.isInteger(length) || length < 0 || length > 1000)
    throw new RangeError(
      "Simulated FlatList requires between 0 and 1000 items",
    );
  if (length > 0 && !renderItem) unsupported("missing renderItem");

  const keys = new Set<string>();
  const rows = Array.from({ length }, (_, index) => {
    const item = data![index];
    const key = String(keyExtractor(item, index));

    if (keys.has(key))
      throw new Error(`Duplicate simulated FlatList key: ${key}`);
    keys.add(key);

    return (
      <React.Fragment key={key}>
        {renderItem!({
          item,
          index,
          separators: {
            highlight: () => unsupported("separators.highlight"),
            unhighlight: () => unsupported("separators.unhighlight"),
            updateProps: () => unsupported("separators.updateProps"),
          },
        })}
      </React.Fragment>
    );
  });

  return React.createElement("FlatList", hostProps, rows);
}
