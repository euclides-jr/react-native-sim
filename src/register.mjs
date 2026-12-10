import { registerHooks } from "node:module";

globalThis.requestAnimationFrame ??= (callback) =>
  setTimeout(() => callback(performance.now()), 16);
globalThis.cancelAnimationFrame ??= (handle) => clearTimeout(handle);

const adapters = new Map([
  ["react-native", new URL("./compat/react-native.tsx", import.meta.url).href],
  [
    "react-native-screens",
    new URL("./compat/screens.tsx", import.meta.url).href,
  ],
  [
    "react-native-safe-area-context",
    new URL("./compat/safe-area.tsx", import.meta.url).href,
  ],
]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const adapter = adapters.get(specifier);

    if (adapter) return nextResolve(adapter, context);

    if (specifier.startsWith("react-native/")) {
      throw new Error(`Unsupported React Native deep import: ${specifier}`);
    }

    // Load native-stack's JS integration against the screens adapter, without
    // loading any UIKit/Android implementation.
    if (
      context.parentURL?.includes(
        "/@react-navigation/native-stack/lib/module/",
      ) &&
      /^\.\.\/views\/NativeStackView(\.js)?$|^\.\/views\/NativeStackView(\.js)?$/.test(
        specifier,
      )
    ) {
      return nextResolve(specifier.replace(/(\.js)?$/, ".native.js"), context);
    }

    // Node doesn't perform Metro's native extension selection. The container's
    // platform hooks must use native implementations rather than browser globals.
    if (
      context.parentURL?.includes("/@react-navigation/native/lib/module/") &&
      /^\.\/use(Linking|DocumentTitle|BackButton)(\.js)?$/.test(specifier)
    ) {
      const nativeFile = specifier.replace(/(\.js)?$/, ".native.js");

      return nextResolve(nativeFile, context);
    }

    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    // Navigation imports its bundled header icons even when headers are disabled.
    if (url.includes("/@react-navigation/elements/") && url.endsWith(".png")) {
      return {
        format: "module",
        source: `export default ${JSON.stringify({ uri: url })};`,
        shortCircuit: true,
      };
    }

    return nextLoad(url, context);
  },
});
