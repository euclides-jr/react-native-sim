import React from "react";
import { View } from "./react-native.tsx";

export const compatibilityFlags = {
  usesNewAndroidHeaderHeightImplementation: true,
};

export function ScreenContainer(props: any) {
  return React.createElement("ScreenContainer", props);
}

export function ScreenStack({ children, ...props }: any) {
  return React.createElement("ScreenStack", props, children);
}

export function Screen({ activityState = 2, children, hidden, ...props }: any) {
  if (![0, 1, 2].includes(activityState))
    throw new Error(`Unsupported screen activityState: ${activityState}`);
  if (props.freezeOnBlur)
    throw new Error("Screen freezing is not supported by react-native-sim");

  return React.createElement(
    "Screen",
    {
      ...props,
      activityState,
      hidden: hidden || activityState === 0,
    },
    children,
  );
}

export function ScreenStackItem({
  headerConfig,
  stackAnimation,
  stackPresentation,
  children,
  contentStyle,
  ...props
}: any) {
  if (headerConfig?.hidden !== true)
    throw new Error("Native headers are not supported; set headerShown: false");
  if (stackAnimation !== "none")
    throw new Error(
      "Native transitions are not supported; set animation: 'none'",
    );
  if (stackPresentation !== undefined && stackPresentation !== "push")
    throw new Error(
      "Modal screen presentations are not supported by react-native-sim",
    );
  if (props.gestureEnabled === true || props.fullScreenSwipeEnabled === true)
    throw new Error(
      "Native screen gestures are not supported by react-native-sim",
    );

  return (
    <Screen
      {...props}
      stackAnimation={stackAnimation}
      stackPresentation={stackPresentation}
    >
      <View style={contentStyle}>{children}</View>
    </Screen>
  );
}

function unsupportedHeader(): never {
  throw new Error(
    "Native screen header components are not supported by react-native-sim",
  );
}

export const isSearchBarAvailableForCurrentPlatform = false;

export const ScreenStackHeaderBackButtonImage = unsupportedHeader;

export const ScreenStackHeaderCenterView = unsupportedHeader;

export const ScreenStackHeaderLeftView = unsupportedHeader;

export const ScreenStackHeaderRightView = unsupportedHeader;

export const ScreenStackHeaderSearchBarView = unsupportedHeader;

export const SearchBar = unsupportedHeader;
