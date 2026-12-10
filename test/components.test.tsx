import assert from "node:assert/strict";
import { test } from "node:test";
import React, { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { mount } from "../src/standalone.ts";

test("FlatList renders keyed rows in data order and retains state across a reorder", async () => {
  function Row({ id }: { id: string }) {
    const [count, setCount] = useState(0);

    return (
      <Pressable testID={id} onPress={() => setCount(count + 1)}>
        <Text>
          {id}: {count}
        </Text>
      </Pressable>
    );
  }

  function Catalog() {
    const [reverse, setReverse] = useState(false);

    return (
      <View>
        <Pressable testID="reverse" onPress={() => setReverse(true)} />
        <FlatList
          testID="list"
          data={
            reverse ? [{ id: "b" }, { id: "a" }] : [{ id: "a" }, { id: "b" }]
          }
          renderItem={({ item }) => <Row id={item.id} />}
        />
      </View>
    );
  }

  const app = await mount(<Catalog />);

  try {
    await app.press({ testID: "a" });
    await app.press({ testID: "reverse" });
    assert.deepEqual(
      app
        .queryAll({ text: ": ", exact: false, within: { testID: "list" } })
        .map((row) => row.text),
      ["b: 0", "a: 1"],
    );
  } finally {
    await app.close();
  }

  await assert.rejects(
    mount(
      <FlatList data={[]} renderItem={() => null} onEndReached={() => {}} />,
    ),
    /Unsupported simulated FlatList operation: onEndReached/,
  );
});

test("input focus transfers, submit dispatches the current value before blur, and clear updates uncontrolled state", async () => {
  const events: string[] = [];
  const first = { testID: "first" };
  const second = { testID: "second" };

  const app = await mount(
    <View>
      <TextInput
        testID="first"
        defaultValue="initial"
        onFocus={() => events.push("focus first")}
        onEndEditing={() => events.push("end first")}
        onBlur={() => events.push("blur first")}
      />
      <TextInput
        testID="second"
        onFocus={() => events.push("focus second")}
        onSubmitEditing={(event) =>
          events.push(`submit ${event.nativeEvent.text}`)
        }
        onEndEditing={() => events.push("end second")}
        onBlur={() => events.push("blur second")}
      />
      <TextInput testID="controlled" value="fixed" />
      <TextInput
        testID="readonly"
        editable={false}
        onSubmitEditing={() => events.push("read-only submit")}
      />
      <View accessibilityElementsHidden>
        <TextInput
          testID="hidden"
          onSubmitEditing={() => events.push("hidden submit")}
        />
      </View>
    </View>,
  );

  try {
    app.expectValue(first, "initial");
    await app.focus(first);
    await app.focus(first);
    await app.focus(second);
    await app.type(second, "hello");
    app.expectValue(second, "hello");
    await app.submit(second);
    await app.blur(second);
    await app.clear(second);
    app.expectValue(second, "");
    await app.clear({ testID: "controlled" });
    app.expectValue({ testID: "controlled" }, "fixed");
    await assert.rejects(app.submit({ testID: "readonly" }), /Read-only/);
    await assert.rejects(app.submit({ testID: "hidden" }), /found 0/);
    assert.deepEqual(events, [
      "focus first",
      "end first",
      "blur first",
      "focus second",
      "submit hello",
      "end second",
      "blur second",
    ]);
  } finally {
    await app.close();
  }
});
