import { AsyncLocalStorage } from "node:async_hooks";

type Handler = () => boolean | null | undefined;

const currentScope = new AsyncLocalStorage<BackScope>();

export class BackScope {
  private handlers: Handler[] = [];
  private closed = false;

  run<T>(callback: () => T): T {
    return currentScope.run(this, callback);
  }

  subscribe(handler: Handler) {
    if (this.closed) throw new Error("App is closed");
    if (!this.handlers.includes(handler)) this.handlers.push(handler);

    return {
      remove: () => {
        const index = this.handlers.indexOf(handler);

        if (index !== -1) this.handlers.splice(index, 1);
      },
    };
  }

  dispatch(): boolean {
    // Match BackHandler.android's reverse registration order and short circuit.
    for (let index = this.handlers.length - 1; index >= 0; index--) {
      if (this.handlers[index]?.()) return true;
    }

    // The simulator reports an unhandled event; it never exits the Node process.
    return false;
  }

  clear() {
    this.closed = true;
    this.handlers = [];
  }
}

export const BackHandler = {
  addEventListener(event: string, handler: Handler) {
    if (event !== "hardwareBackPress")
      throw new Error(`Unsupported back event: ${event}`);

    const scope = currentScope.getStore();

    if (!scope) throw new Error("Register back handlers inside a mounted app");

    return scope.subscribe(handler);
  },
  exitApp(): never {
    throw new Error("Native app exit is not supported by react-native-sim");
  },
};
