import { setTimeout as hostDelay } from "node:timers/promises";
import { performance } from "node:perf_hooks";
import type React from "react";
import { act } from "react";
import { createRoot, type TestInstance } from "test-renderer";
import {
  MemoryEngine,
  QueryError,
  queryError,
  selectViews,
  type AccessibilityState,
  type Engine,
  type Query,
  type View,
} from "./engine.ts";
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

function metadata(node: TestInstance, content: string): Partial<View> {
  const props = node.props;
  const legacy = props.accessibilityState;
  const checked = props["aria-checked"] ?? legacy?.checked;
  const boolean = (value: unknown) =>
    typeof value === "boolean" ? value : undefined;
  const string = (value: unknown) =>
    typeof value === "string" ? value : undefined;
  const state: AccessibilityState = {
    disabled:
      props.disabled === true ||
      (props["aria-disabled"] ?? legacy?.disabled) === true,
    selected: boolean(props["aria-selected"] ?? legacy?.selected),
    busy: boolean(props["aria-busy"] ?? legacy?.busy),
    expanded: boolean(props["aria-expanded"] ?? legacy?.expanded),
    checked:
      typeof checked === "boolean" || checked === "mixed" ? checked : undefined,
  };

  return {
    text: node.type === "Text" ? content : undefined,
    testID: string(props.testID),
    role:
      string(props.role ?? props.accessibilityRole) ??
      (node.type === "TextInput" ? "textbox" : undefined),
    name:
      string(props["aria-label"] ?? props.accessibilityLabel) ??
      (content || undefined),
    state,
    value:
      node.type === "TextInput"
        ? (string(props.value ?? props.defaultValue) ?? "")
        : undefined,
  };
}

export type WaitOptions = {
  timeout?: number;
  interval?: number;
  advanceTimers?: boolean;
};

export async function mount(
  element: React.ReactElement,
  engineOrOptions: Engine | SimulationOptions = {},
) {
  const options =
    "commit" in engineOrOptions ? { engine: engineOrOptions } : engineOrOptions;

  return mountInScope(element, options.engine, new SimulationScope(options));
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
      mounted = await mountInScope(element, options.engine, scope);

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
  customEngine: Engine | undefined,
  scope: SimulationScope,
) {
  const engine = customEngine ?? new MemoryEngine();
  const renderer = createRoot({ textComponentTypes: ["Text"] });
  let closed = false;
  let nodes = new Map<number, TestInstance>();
  let snapshot: View | undefined;
  let focusedInput: object | undefined;
  const visibleInputs = new Map<object, TestInstance>();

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
    visibleInputs.clear();
    let id = 0;

    function visit(
      node: TestInstance,
      ancestorHidden = false,
    ): { view: View; content: string } {
      const key = ++id;
      const hidden = isHidden(node);
      const children: View[] = [];
      const text: string[] = [];

      nodes.set(key, node);
      const subtreeHidden = hidden || ancestorHidden;

      if (
        !subtreeHidden &&
        node.type === "TextInput" &&
        node.props.inputIdentity
      )
        visibleInputs.set(node.props.inputIdentity, node);
      for (const child of node.children) {
        if (typeof child === "string") text.push(child);
        else {
          const result = visit(child, subtreeHidden);

          children.push(result.view);
          text.push(result.content);
        }
      }

      const content = hidden ? "" : text.join("");

      return {
        content,
        view: {
          id: key,
          type: node.type,
          ...metadata(node, content),
          label:
            node.props.accessibilityLabel ??
            (node.type === "Text" ? content : undefined),
          hidden,
          children,
        },
      };
    }

    snapshot = {
      id: 0,
      type: "Root",
      hidden: false,
      children: renderer.container.children.flatMap((child) =>
        typeof child === "string" ? [] : [visit(child).view],
      ),
    };
    if (focusedInput && !visibleInputs.has(focusedInput))
      focusedInput = undefined;
    // The owned engine copies its input. Isolate the runtime tree from caller-supplied engines.
    engine.commit(customEngine ? structuredClone(snapshot) : snapshot);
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
      visibleInputs.clear();
      focusedInput = undefined;
      snapshot = undefined;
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

  function queryAll(query: Query) {
    sync();

    return selectViews(snapshot, query);
  }

  function single(query: Query, optional: boolean): View | undefined {
    const matches = queryAll(query);

    if (matches.length > 1 || (!optional && matches.length === 0))
      throw queryError(
        snapshot,
        query,
        matches,
        optional ? "at most one visible view" : "one visible view",
      );

    return matches[0];
  }

  function getBy(query: Query): View {
    return single(query, false)!;
  }

  function expectAbsent(query: Query) {
    const matches = queryAll(query);

    if (matches.length !== 0)
      throw queryError(snapshot, query, matches, "no visible views");
  }

  async function waitFor<T>(
    check: () => T,
    options: WaitOptions = {},
  ): Promise<T> {
    const { timeout = 1000, interval = 10, advanceTimers = false } = options;

    if (
      !Number.isFinite(timeout) ||
      timeout < 0 ||
      timeout > 2_147_483_647 ||
      !Number.isFinite(interval) ||
      interval < 1 ||
      interval > 2_147_483_647
    )
      throw new RangeError(
        "Wait timeout must be nonnegative and interval at least 1 ms, within the host timer range",
      );

    const deadline = performance.now() + timeout;
    const virtualDeadline = scope.device.scheduler.now + timeout;
    let timerBudget = 1000;

    await update(() => {});
    for (;;) {
      try {
        const result = check();

        if (
          result &&
          typeof (result as unknown as PromiseLike<unknown>).then === "function"
        ) {
          void Promise.resolve(result).catch(() => {});
          throw new TypeError("waitFor requires a synchronous check");
        }

        return result;
      } catch (error) {
        if (
          !(error instanceof QueryError) &&
          !(
            error instanceof Error &&
            (error.name === "AssertionError" || "matcherResult" in error)
          )
        )
          throw error;

        const remaining = advanceTimers
          ? virtualDeadline - scope.device.scheduler.now
          : deadline - performance.now();

        const nextTimer = advanceTimers
          ? (scope.device.scheduler.next()?.due ?? Infinity)
          : Infinity;

        if (remaining <= 0 && nextTimer > virtualDeadline)
          throw new Error(
            `waitFor timed out after ${timeout} ms: ${error.message}`,
            { cause: error },
          );

        const step = Math.min(interval, remaining);

        if (advanceTimers) {
          const now = scope.device.scheduler.now;
          // Skip polling points at which no virtual callback can have run.
          const idleSteps = Math.max(
            1,
            Math.ceil((nextTimer - now) / interval),
          );
          const target = Math.min(
            virtualDeadline,
            now + Math.max(step, idleSteps * interval),
          );

          timerBudget -= await advanceTo(target, timerBudget);
        } else {
          await update(async () => {
            await hostDelay(step);
          });
        }
      }
    }
  }

  function visible(label: string) {
    sync();

    return engine.find(label);
  }

  function expectState(query: Query, state: AccessibilityState) {
    const view = getBy(query);

    for (const [key, expected] of Object.entries(state)) {
      if (view.state?.[key as keyof AccessibilityState] !== expected)
        throw queryError(
          snapshot,
          query,
          [view],
          `a view with state ${JSON.stringify(state)} (actual ${JSON.stringify(view.state)})`,
        );
    }

    return view;
  }

  function expectValue(query: Query, value: string) {
    const view = getBy(query);

    if (view.value !== value)
      throw queryError(
        snapshot,
        query,
        [view],
        "a view with the expected input value",
      );

    return view;
  }

  function actionNode(target: string | Query) {
    const view = typeof target === "string" ? visible(target) : getBy(target);
    const node = nodes.get(view.id)!;

    if (metadata(node, "").state?.disabled) throw new Error("Disabled view");

    return node;
  }

  function requireEditable(node: TestInstance) {
    if (node.props.editable === false || node.props.readOnly === true)
      throw new Error("Read-only view");
  }

  async function invoke(
    target: string | Query,
    handler: string,
    ...args: unknown[]
  ) {
    const node = actionNode(target);

    if (handler === "onChangeText") requireEditable(node);
    if (typeof node.props[handler] !== "function")
      throw new Error(`Unsupported interaction: ${handler}`);
    await update(async () => {
      dispatch(node, handler, ...args);
    });
  }

  function dispatch(node: TestInstance, handler: string, ...args: unknown[]) {
    // Native dispatch does not await asynchronous handlers.
    scope.observe(node.props[handler]?.(...args));
  }

  function inputEvent(node: TestInstance) {
    return { nativeEvent: { text: node.props.value as string } };
  }

  function blurFocusedInput() {
    const node = focusedInput && visibleInputs.get(focusedInput);

    focusedInput = undefined;
    if (!node) return;
    dispatch(node, "onEndEditing", inputEvent(node));
    dispatch(node, "onBlur", inputEvent(node));
  }

  async function interactWithInput(
    target: string | Query,
    action: "focus" | "blur" | "submit" | "clear",
  ) {
    const node = actionNode(target);
    const identity = node.props.inputIdentity as object | undefined;

    if (node.type !== "TextInput" || !identity || !visibleInputs.has(identity))
      throw new Error(
        `Unsupported interaction: ${action} requires a visible TextInput`,
      );
    if (action !== "blur") requireEditable(node);

    await update(async () => {
      if (action === "focus") {
        if (focusedInput === identity) return;
        blurFocusedInput();
        focusedInput = identity;
        dispatch(node, "onFocus", inputEvent(node));
      } else if (action === "clear") {
        dispatch(node, "onChangeText", "");
      } else if (action === "blur") {
        if (focusedInput === identity) blurFocusedInput();
      } else {
        const { multiline, blurOnSubmit, submitBehavior } = node.props;
        const behavior =
          submitBehavior ??
          (multiline
            ? blurOnSubmit
              ? "blurAndSubmit"
              : "newline"
            : blurOnSubmit === false
              ? "submit"
              : "blurAndSubmit");

        if (multiline && behavior === "newline")
          throw new Error(
            "Unsupported interaction: multiline newline insertion",
          );
        dispatch(node, "onSubmitEditing", inputEvent(node));
        if (focusedInput === identity && behavior !== "submit")
          blurFocusedInput();
      }
    });
  }

  return {
    press: (label: string | Query) => invoke(label, "onPress"),
    type: (label: string | Query, value: string) =>
      invoke(label, "onChangeText", value),
    clear: (target: string | Query) => interactWithInput(target, "clear"),
    focus: (target: string | Query) => interactWithInput(target, "focus"),
    blur: (target: string | Query) => interactWithInput(target, "blur"),
    submit: (target: string | Query) => interactWithInput(target, "submit"),
    getBy,
    queryBy: (query: Query) => single(query, true),
    queryAll,
    expectPresent: getBy,
    expectAbsent,
    expectEnabled: (query: Query, enabled = true) =>
      expectState(query, { disabled: !enabled }),
    expectValue,
    expectState,
    waitFor,
    findBy: (query: Query, options?: WaitOptions) =>
      waitFor(() => getBy(query), options),
    visible,
    async deliverURL(url: string) {
      await update(async () => {
        try {
          scope.device.links.dispatch(url, (result) => scope.observe(result));
        } catch (error) {
          // Report after React commits updates from earlier listeners.
          scope.observe(Promise.reject(error));
        }
      });
    },
    async back(): Promise<boolean> {
      let handled = false;

      await update(async () => {
        handled = scope.device.back.dispatch();
      });

      return handled;
    },
    now() {
      ensureOpen();

      return scope.device.scheduler.now;
    },
    pendingTimers() {
      ensureOpen();

      return scope.device.scheduler.pending;
    },
    async advanceTime(milliseconds: number, limit = 1000) {
      ensureOpen();
      if (!Number.isFinite(milliseconds) || milliseconds < 0)
        throw new RangeError("Time advance must be finite and nonnegative");
      const target = scope.device.scheduler.now + milliseconds;

      if (!Number.isFinite(target))
        throw new RangeError("Virtual time overflow");
      validateTimerLimit(limit);
      await advanceTo(target, limit);
    },
    async runAllTimers(limit = 1000) {
      ensureOpen();
      validateTimerLimit(limit);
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

  function validateTimerLimit(limit: number) {
    if (!Number.isInteger(limit) || limit < 1)
      throw new RangeError("Timer limit must be a positive integer");
  }

  async function advanceTo(target: number, limit: number): Promise<number> {
    ensureOpen();
    let fired = 0;

    while (
      (scope.device.scheduler.next()?.due ?? Infinity) <= target &&
      scope.device.scheduler.pending > 0
    ) {
      if (fired >= limit)
        throw new Error(
          `Timer limit ${limit} exceeded; a recurring timer may still be active`,
        );
      fired++;
      await update(async () => {
        scope.observe(scope.device.scheduler.fire());
      });
    }

    if (Number.isFinite(target))
      await update(async () => {
        scope.device.scheduler.now = target;
      });

    return fired;
  }
}
