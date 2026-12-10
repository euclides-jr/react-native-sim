import React, { useRef, useState } from "react";
import type { TextInputProps } from "react-native";
import profile from "../platform.cjs";

export { BackHandler } from "./back-handler.ts";

export { NativeModules, TurboModuleRegistry } from "./native-modules.ts";

function host(type: string) {
  return function Host({ ref: _ref, ...props }: any) {
    // No native ref or layout API is available in the headless renderer.
    return React.createElement(type, props);
  };
}

export const View = host("View");

export const Text = host("Text");

export const Pressable = host("Pressable");

const TextInputHost = host("TextInput");

export function TextInput({
  ref: _ref,
  value,
  defaultValue,
  onChangeText,
  ...props
}: TextInputProps & { ref?: unknown }) {
  const identity = useRef({});
  const [uncontrolledValue, setValue] = useState(defaultValue ?? "");

  return React.createElement(TextInputHost, {
    ...props,
    inputIdentity: identity.current,
    value: value ?? uncontrolledValue,
    onChangeText(text: string) {
      if (value === undefined) setValue(text);

      return onChangeText?.(text);
    },
  });
}

export { FlatList } from "./flat-list.tsx";

export const Image = host("Image");

export const Platform = {
  OS: profile.os,
  Version: profile.version,
  isPad: false,
  isTV: false,
  select<T>(options: {
    ios?: T;
    android?: T;
    native?: T;
    default?: T;
  }): T | undefined {
    if (profile.os in options) return options[profile.os];
    if ("native" in options) return options.native;

    return options.default;
  },
};

export function flattenStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style))
    return Object.assign({}, ...style.map(flattenStyle));

  return style && typeof style === "object" ? { ...style } : {};
}

export const StyleSheet = {
  create: <T,>(styles: T): T => styles,
  flatten: flattenStyle,
  compose: (first: unknown, second: unknown) => [first, second],
  hairlineWidth: 1,
  absoluteFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  absoluteFillObject: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
};

const windowSize = {
  width: profile.width,
  height: profile.height,
  scale: 1,
  fontScale: 1,
};

export const Dimensions = {
  get(name: string) {
    if (name !== "window" && name !== "screen")
      throw new Error(`Unsupported dimension: ${name}`);

    return { ...windowSize };
  },
};

export const PixelRatio = { get: () => 1 };

export const I18nManager = {
  isRTL: false,
  getConstants: () => ({ isRTL: false }),
};

class AnimatedValue {
  constructor(private value: number) {}

  setValue(value: number) {
    this.value = value;
  }

  __getValue() {
    return this.value;
  }
}

export function useAnimatedValue(value: number) {
  const ref = useRef<AnimatedValue | null>(null);

  ref.current ??= new AnimatedValue(value);

  return ref.current;
}

export const StatusBar = { currentHeight: 0 };

function unsupportedAnimation(): never {
  throw new Error("Animated transitions are not supported by react-native-sim");
}

export const Animated = {
  Value: AnimatedValue,
  View,
  Text,
  Image,
  createAnimatedComponent: <T,>(component: T): T => component,
  timing: unsupportedAnimation,
  spring: unsupportedAnimation,
  add: (value: AnimatedValue, offset: number) => ({
    __getValue: () => value.__getValue() + offset,
  }),
  // The native JS navigator binds header measurement even with headers hidden.
  // Invoking it requires layout support, which this simulator does not provide.
  event: () => () => {
    throw new Error(
      "Native animated events are not supported by react-native-sim",
    );
  },
};

export const Easing = {
  linear: (value: number) => value,
  quad: (value: number) => value * value,
  inOut: (easing: (value: number) => number) => (value: number) =>
    value < 0.5 ? easing(value * 2) / 2 : 1 - easing((1 - value) * 2) / 2,
};

function unsupportedLinking(): never {
  throw new Error("Native linking is not supported by react-native-sim");
}

const urlListeners = new Set<(event: { url: string }) => void>();

export const Linking = {
  getInitialURL: unsupportedLinking,
  addEventListener(event: string, handler: (event: { url: string }) => void) {
    if (event !== "url") throw new Error(`Unsupported linking event: ${event}`);
    urlListeners.add(handler);

    return {
      remove: () => {
        urlListeners.delete(handler);
      },
    };
  },
  openURL: unsupportedLinking,
};
