import * as timers from "node:timers";
import { simulationContext } from "./context.ts";

let installed = false;

export function installScheduling(): void {
  if (installed) return;
  installed = true;
  const host = globalThis as any;
  const nativeFrame =
    host.requestAnimationFrame ??
    ((callback: (time: number) => void) =>
      timers.setTimeout(() => callback(performance.now()), 16));
  const nativeCancelFrame = host.cancelAnimationFrame ?? timers.clearTimeout;

  function schedule(
    callback: (...args: any[]) => unknown,
    delay: number,
    args: unknown[],
    repeat: boolean,
  ) {
    const scope = simulationContext.getStore();

    if (!scope)
      return repeat
        ? timers.setInterval(callback, delay, ...args)
        : timers.setTimeout(callback, delay, ...args);
    scope.ensureOpen();
    if (typeof callback !== "function")
      throw new TypeError("Timer callback must be a function");
    const milliseconds = Math.max(0, Number(delay ?? 0));
    const interval = repeat ? Math.max(1, milliseconds) : undefined;

    return scope.device.scheduler.schedule(
      () => callback(...args),
      repeat ? interval! : milliseconds,
      interval,
    );
  }

  function cancel(handle: any) {
    if (typeof handle === "number" && handle < 0) {
      const scope = simulationContext.getStore();

      if (!scope)
        throw new Error("Cancel simulated timers inside their owning app");
      scope.device.scheduler.cancel(handle);

      return;
    }

    timers.clearTimeout(handle);
  }

  host.setTimeout = (
    callback: (...args: any[]) => unknown,
    delay = 0,
    ...args: unknown[]
  ) => schedule(callback, delay, args, false);
  host.setInterval = (
    callback: (...args: any[]) => unknown,
    delay = 0,
    ...args: unknown[]
  ) => schedule(callback, delay, args, true);
  host.clearTimeout = cancel;
  host.clearInterval = cancel;
  host.setImmediate = (
    callback: (...args: any[]) => unknown,
    ...args: unknown[]
  ) => {
    const scope = simulationContext.getStore();

    if (!scope) return timers.setImmediate(callback, ...args);
    scope.ensureOpen();
    if (typeof callback !== "function")
      throw new TypeError("Timer callback must be a function");

    return scope.device.scheduler.schedule(() => callback(...args), 0);
  };

  host.clearImmediate = (handle: any) => {
    if (typeof handle === "number" && handle < 0) cancel(handle);
    else timers.clearImmediate(handle);
  };

  host.requestAnimationFrame = (callback: (time: number) => unknown) => {
    const scope = simulationContext.getStore();

    if (!scope) return nativeFrame(callback);
    scope.ensureOpen();
    if (typeof callback !== "function")
      throw new TypeError("Frame callback must be a function");
    const due = (Math.floor(scope.device.scheduler.now / 16) + 1) * 16;

    return scope.device.scheduler.schedule(
      () => callback(scope.device.scheduler.now),
      due - scope.device.scheduler.now,
    );
  };

  host.cancelAnimationFrame = (handle: any) => {
    if (typeof handle === "number" && handle < 0) cancel(handle);
    else nativeCancelFrame(handle);
  };
}
