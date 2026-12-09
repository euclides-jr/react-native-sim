import React from "react";

function host(type: string) {
  return function Host({ ref: _ref, ...props }: any) {
    // No native ref or layout API is available in the headless renderer.
    return React.createElement(type, props);
  };
}

export const View = host("View");

export const Text = host("Text");

export const Pressable = host("Pressable");

export const TextInput = host("TextInput");

export const Image = host("Image");

export const Platform = {
  OS: "ios",
  Version: 18,
  isPad: false,
  isTV: false,
  select<T>(options: { ios?: T; native?: T; default?: T }): T | undefined {
    if ("ios" in options) return options.ios;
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

const windowSize = { width: 390, height: 844, scale: 1, fontScale: 1 };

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
}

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
};

export const Easing = {
  linear: (value: number) => value,
  quad: (value: number) => value * value,
  inOut: (easing: (value: number) => number) => (value: number) =>
    value < 0.5 ? easing(value * 2) / 2 : 1 - easing((1 - value) * 2) / 2,
};

const backListeners = new Set<() => boolean>();

export const BackHandler = {
  addEventListener(event: string, handler: () => boolean) {
    if (event !== "hardwareBackPress")
      throw new Error(`Unsupported back event: ${event}`);
    backListeners.add(handler);

    return {
      remove: () => {
        backListeners.delete(handler);
      },
    };
  },
  exitApp(): never {
    throw new Error("Native app exit is not supported by react-native-sim");
  },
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
