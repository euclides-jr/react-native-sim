import type React from "react";
import { act } from "react";
import { createRoot, type TestInstance } from "test-renderer";
import { MemoryEngine, type Engine, type View } from "./engine.ts";
import { flattenStyle } from "./compat/react-native.tsx";
import { SimulationScope, type SimulationOptions } from "./simulation.ts";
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
  engineOrOptions: Engine | SimulationOptions = {},
) {
  const options =
    "commit" in engineOrOptions ? { engine: engineOrOptions } : engineOrOptions;

  return mountInScope(
    element,
    options.engine ?? new MemoryEngine(),
    new SimulationScope(options),
  );
}

export function createSimulator(options: SimulationOptions = {}) {
  const scope = new SimulationScope(options);
  let mounted: Awaited<ReturnType<typeof mountInScope>> | undefined;
  let started = false;

  return {
    run: <T,>(callback: () => T): T => scope.run(callback),
    async mount(element: React.ReactElement) {
      scope.ensureOpen();
      if (started)
        throw new Error(
          "A simulator owns one mount; create another simulator for another app",
        );
      started = true;
      mounted = await mountInScope(
        element,
        options.engine ?? new MemoryEngine(),
        scope,
      );

      return mounted;
    },
    async close() {
      if (mounted) await mounted.close();
      else scope.dispose();
    },
  };
}

async function mountInScope(
  element: React.ReactElement,
  engine: Engine,
  scope: SimulationScope,
) {
  const renderer = createRoot({ textComponentTypes: ["Text"] });
  let closed = false;
  let nodes = new Map<number, TestInstance>();

  function ensureOpen() {
    if (closed) throw new Error("App is closed");
    scope.ensureOpen();
  }

  async function update(callback: () => void | Promise<void>) {
    ensureOpen();
    await scope.run(async () => {
      await act(callback);
    });
    sync();
    scope.checkErrors();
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
      await scope.run(async () => {
        await act(async () => renderer.unmount());
      });
    } finally {
      closed = true;
      scope.dispose();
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
      // Native event dispatch does not await asynchronous handler completion.
      // Pending timer work is driven explicitly by advanceTime/runAllTimers.
      scope.observe(node.props[handler](...args));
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
        handled = scope.back.dispatch();
      });

      return handled;
    },
    now() {
      ensureOpen();

      return scope.scheduler.now;
    },
    pendingTimers() {
      ensureOpen();

      return scope.scheduler.pending;
    },
    async advanceTime(milliseconds: number, limit = 1000) {
      ensureOpen();
      if (!Number.isFinite(milliseconds) || milliseconds < 0)
        throw new RangeError("Time advance must be finite and nonnegative");
      const target = scope.scheduler.now + milliseconds;

      if (!Number.isFinite(target))
        throw new RangeError("Virtual time overflow");
      await advanceTo(target, limit);
    },
    async runAllTimers(limit = 1000) {
      await advanceTo(Infinity, limit);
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

  async function advanceTo(target: number, limit: number) {
    ensureOpen();
    if (!Number.isInteger(limit) || limit < 1)
      throw new RangeError("Timer limit must be a positive integer");
    let fired = 0;

    while (
      (scope.scheduler.next()?.due ?? Infinity) <= target &&
      scope.scheduler.pending > 0
    ) {
      if (fired++ >= limit)
        throw new Error(
          `Timer limit ${limit} exceeded; a recurring timer may still be active`,
        );
      await update(async () => {
        scope.observe(scope.scheduler.fire());
      });
    }

    if (Number.isFinite(target))
      await update(async () => {
        scope.scheduler.now = target;
      });
  }
}
