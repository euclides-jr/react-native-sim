import React, { createContext, useContext } from "react";
import { View } from "./react-native.tsx";

export const initialWindowMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

export const SafeAreaInsetsContext = createContext(initialWindowMetrics.insets);

export const SafeAreaFrameContext = createContext(initialWindowMetrics.frame);

export function SafeAreaProvider({
  initialMetrics = initialWindowMetrics,
  children,
  ...props
}: any) {
  return (
    <SafeAreaInsetsContext.Provider value={initialMetrics.insets}>
      <SafeAreaFrameContext.Provider value={initialMetrics.frame}>
        <View {...props}>{children}</View>
      </SafeAreaFrameContext.Provider>
    </SafeAreaInsetsContext.Provider>
  );
}

export function useSafeAreaInsets() {
  return useContext(SafeAreaInsetsContext);
}

export function useSafeAreaFrame() {
  return useContext(SafeAreaFrameContext);
}
