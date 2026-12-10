import React, { createContext, useContext, useState } from "react";
import type {
  EdgeInsets,
  Metrics,
  Rect,
  SafeAreaProviderProps,
  SafeAreaViewProps,
} from "react-native-safe-area-context";
import profile from "../platform.cjs";
import { View, flattenStyle } from "./react-native.tsx";

export const initialWindowMetrics: Metrics = {
  frame: { x: 0, y: 0, width: profile.width, height: profile.height },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

export const SafeAreaInsetsContext = createContext<EdgeInsets | null>(null);

export const SafeAreaFrameContext = createContext<Rect | null>(null);

export function validateMetrics(metrics: Metrics): void {
  for (const [key, value] of Object.entries({
    x: metrics?.frame?.x,
    y: metrics?.frame?.y,
    width: metrics?.frame?.width,
    height: metrics?.frame?.height,
    top: metrics?.insets?.top,
    right: metrics?.insets?.right,
    bottom: metrics?.insets?.bottom,
    left: metrics?.insets?.left,
  })) {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      (key !== "x" && key !== "y" && value < 0)
    ) {
      throw new Error(`Invalid safe-area metric: ${key}`);
    }
  }
}

export function SafeAreaProvider({
  initialMetrics,
  initialSafeAreaInsets,
  children,
  ref: _ref,
  ...props
}: SafeAreaProviderProps & { ref?: unknown }) {
  const parentInsets = useContext(SafeAreaInsetsContext);
  const parentFrame = useContext(SafeAreaFrameContext);
  const [metrics, setMetrics] = useState<Metrics>(() => {
    const value = {
      frame: initialMetrics?.frame ?? parentFrame ?? initialWindowMetrics.frame,
      insets:
        initialMetrics?.insets ??
        initialSafeAreaInsets ??
        parentInsets ??
        initialWindowMetrics.insets,
    };

    validateMetrics(value);

    return structuredClone(value);
  });
  const onInsetsChange = ({ nativeEvent }: { nativeEvent: Metrics }) => {
    validateMetrics(nativeEvent);
    setMetrics(structuredClone(nativeEvent));
  };

  return React.createElement(
    "SafeAreaProvider",
    { ...props, onInsetsChange },
    <SafeAreaFrameContext.Provider value={metrics.frame}>
      <SafeAreaInsetsContext.Provider value={metrics.insets}>
        {children}
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>,
  );
}

export function useSafeAreaInsets(): EdgeInsets {
  const value = useContext(SafeAreaInsetsContext);

  if (!value)
    throw new Error(
      "No safe area value available; render SafeAreaProvider at the app root",
    );

  return value;
}

export function useSafeAreaFrame(): Rect {
  const value = useContext(SafeAreaFrameContext);

  if (!value)
    throw new Error(
      "No safe area value available; render SafeAreaProvider at the app root",
    );

  return value;
}

export function SafeAreaView({
  style,
  edges,
  mode = "padding",
  ...props
}: SafeAreaViewProps) {
  const insets = useSafeAreaInsets();
  const flat = flattenStyle(style);
  const applied: Record<string, unknown> = {};

  if (mode !== "padding" && mode !== "margin")
    throw new Error(`Unsupported safe-area mode: ${mode}`);

  for (const edge of ["top", "right", "bottom", "left"] as const) {
    const edgeMode =
      edges == null
        ? "additive"
        : Array.isArray(edges)
          ? edges.includes(edge)
            ? "additive"
            : "off"
          : ((edges as Partial<Record<typeof edge, string>>)[edge] ?? "off");
    const suffix = edge[0].toUpperCase() + edge.slice(1);
    const key = `${mode}${suffix}`;
    const axis =
      edge === "top" || edge === "bottom" ? "Vertical" : "Horizontal";
    const value = flat[key] ?? flat[`${mode}${axis}`] ?? flat[mode] ?? 0;

    if (!["off", "additive", "maximum"].includes(edgeMode))
      throw new Error(`Unsupported safe-area edge mode: ${edgeMode}`);
    if (edgeMode === "off") {
      applied[key] = value;
      continue;
    }

    if (typeof value !== "number" || !Number.isFinite(value))
      throw new Error("SafeAreaView requires numeric spacing on inset edges");
    applied[key] =
      edgeMode === "maximum"
        ? Math.max(value, insets[edge])
        : value + insets[edge];
  }

  return <View {...props} style={[style, applied]} />;
}
