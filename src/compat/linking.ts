import { simulationContext } from "../context.ts";

type Listener = (event: { url: string }) => void;

function validateURL(url: string) {
  // Linking accepts custom schemes as well as web URLs.
  if (typeof url !== "string" || !URL.canParse(url))
    throw new TypeError("Expected an absolute URL");
}

export class LinkScope {
  private listeners = new Set<{ listener: Listener }>();

  constructor(readonly initialURL: string | null = null) {
    if (initialURL !== null) validateURL(initialURL);
  }

  subscribe(listener: Listener) {
    const subscription = { listener };

    this.listeners.add(subscription);

    return {
      remove: () => {
        this.listeners.delete(subscription);
      },
    };
  }

  dispatch(url: string, observe: (result: unknown) => void) {
    validateURL(url);
    for (const { listener } of [...this.listeners]) observe(listener({ url }));
  }

  clear() {
    this.listeners.clear();
  }
}

function activeLinks() {
  const scope = simulationContext.getStore();

  if (!scope) throw new Error("Linking requires an active simulation");
  scope.ensureOpen();

  return scope.device.links;
}

export const Linking = {
  async getInitialURL() {
    return activeLinks().initialURL;
  },
  addEventListener(event: string, listener: Listener) {
    if (event !== "url") throw new Error(`Unsupported linking event: ${event}`);

    return activeLinks().subscribe(listener);
  },
  openURL(): never {
    throw new Error(
      "Native linking openURL is not supported by react-native-sim",
    );
  },
};
