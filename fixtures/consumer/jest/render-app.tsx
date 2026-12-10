import React from "react";
import { render } from "react-native-sim-prototype/jest/runtime";
import { LoginApp } from "../app/login.tsx";
import { createServices } from "../app/session.tsx";
import type { Transport } from "../app/session.tsx";

export function renderLogin({ transport }: { transport?: Transport } = {}) {
  const services = createServices(transport);

  return render(<LoginApp services={services} />);
}
