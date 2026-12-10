import React from "react";
import { render } from "react-native-sim-prototype/jest/runtime";
import { NavigationApp } from "../app/navigation.tsx";

export function renderNavigation() {
  return render(<NavigationApp />);
}
