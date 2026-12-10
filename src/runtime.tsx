import type React from "react";
import { act } from "react";
import { createRoot, type TestInstance } from "test-renderer";
import { MemoryEngine, type Engine, type View } from "./engine.ts";
import { flattenStyle } from "./compat/react-native.tsx";
import { BackScope } from "./compat/back-handler.ts";
import { validateMetrics } from "./compat/safe-area.tsx";
import type { Metrics } from "react-native-safe-area-context";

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
  const backScope = new BackScope();
  let closed = false;
  let nodes = new Map<number, TestInstance>();

  function ensureOpen() {
    if (closed) throw new Error("App is closed");
  }

  async function update(callback: () => void | Promise<void>) {
    ensureOpen();
    await backScope.run(async () => {
      await act(callback);
    });
    sync();
  }

  function sync() {
    ensureOpen();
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

  async function close() {
    if (closed) return;
    try {
      await backScope.run(async () => {
        await act(async () => renderer.unmount());
      });
    } finally {
      closed = true;
      backScope.clear();
      nodes.clear();
      engine.reset();
    }
  }

  try {
    await update(async () => {
      renderer.render(element);
    });
  } catch (error) {
    await close();
    throw error;
  }

  async function invoke(label: string, handler: string, ...args: unknown[]) {
    sync();
    const node = nodes.get(engine.find(label).id)!;

    if (node.props.disabled || node.props.accessibilityState?.disabled)
      throw new Error("Disabled view");
    if (handler === "onChangeText" && node.props.editable === false)
      throw new Error("Read-only view");
    if (typeof node.props[handler] !== "function")
      throw new Error(`Unsupported interaction: ${handler}`);
    await update(async () => {
      await node.props[handler](...args);
    });
  }

  return {
    press: (label: string) => invoke(label, "onPress"),
    type: (label: string, value: string) =>
      invoke(label, "onChangeText", value),
    visible(label: string) {
      sync();

      return engine.find(label);
    },
    async back(): Promise<boolean> {
      let handled = false;

      await update(async () => {
        handled = backScope.dispatch();
      });

      return handled;
    },
    async setSafeArea(metrics: Metrics, label?: string) {
      ensureOpen();
      validateMetrics(metrics);
      const providers = renderer.container.queryAll(
        (node) =>
          node.type === "SafeAreaProvider" &&
          (label === undefined || node.props.accessibilityLabel === label),
      );

      if (providers.length !== 1)
        throw new Error(
          `Expected one safe-area provider, found ${providers.length}; specify its accessibility label`,
        );
      await update(async () => {
        providers[0].props.onInsetsChange({ nativeEvent: metrics });
      });
    },
    close,
  };
}
