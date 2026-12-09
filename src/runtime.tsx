import type React from "react";
import { act } from "react";
import { createRoot, type TestInstance } from "test-renderer";
import { MemoryEngine, type Engine, type View } from "./engine.ts";
import { flattenStyle } from "./compat/react-native.tsx";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

export {
  View as ViewHost,
  Text,
  Pressable,
  TextInput,
} from "./compat/react-native.tsx";

function isHidden(node: TestInstance): boolean {
  return (
    node.props.hidden === true ||
    node.props.accessibilityElementsHidden === true ||
    node.props["aria-hidden"] === true ||
    flattenStyle(node.props.style).display === "none"
  );
}

function textContent(node: TestInstance): string {
  if (isHidden(node)) return "";

  return node.children
    .map((child) => (typeof child === "string" ? child : textContent(child)))
    .join("");
}

export async function mount(
  element: React.ReactElement,
  engine: Engine = new MemoryEngine(),
) {
  const renderer = createRoot({ textComponentTypes: ["Text"] });
  let nodes = new Map<number, TestInstance>();

  function sync() {
    nodes = new Map();
    let id = 0;

    function visit(node: TestInstance): View[] {
      const key = ++id;

      nodes.set(key, node);

      return [
        {
          id: key,
          type: node.type,
          label:
            node.props.accessibilityLabel ??
            (node.type === "Text" ? textContent(node) : undefined),
          hidden: isHidden(node),
          children: node.children.flatMap((c) =>
            typeof c === "string" ? [] : visit(c),
          ),
        },
      ];
    }

    engine.commit({
      id: 0,
      type: "Root",
      hidden: false,
      children: renderer.container.children.flatMap((child) =>
        typeof child === "string" ? [] : visit(child),
      ),
    });
  }

  await act(async () => {
    renderer.render(element);
  });
  sync();

  async function invoke(label: string, handler: string, ...args: unknown[]) {
    sync();
    const node = nodes.get(engine.find(label).id)!;

    if (node.props.disabled || node.props.accessibilityState?.disabled)
      throw new Error("Disabled view");
    if (handler === "onChangeText" && node.props.editable === false)
      throw new Error("Read-only view");
    if (typeof node.props[handler] !== "function")
      throw new Error(`Unsupported interaction: ${handler}`);
    await act(async () => {
      await node.props[handler](...args);
    });
    sync();
  }

  return {
    press: (label: string) => invoke(label, "onPress"),
    type: (label: string, value: string) =>
      invoke(label, "onChangeText", value),
    visible(label: string) {
      sync();

      return engine.find(label);
    },
    async close() {
      await act(async () => renderer.unmount());
      engine.reset();
    },
  };
}
