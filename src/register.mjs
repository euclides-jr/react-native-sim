import { registerHooks } from "node:module";
import { installScheduling } from "./scheduling.ts";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import loader from "./loader.cjs";

const { createLoader, assetSource } = loader;
const application = createLoader(process.cwd());

installScheduling();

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

    try {
      const basedir = context.parentURL?.startsWith("file:")
        ? path.dirname(fileURLToPath(context.parentURL))
        : process.cwd();
      const prepared = application.prepare(specifier, basedir);
      const selectedContext = {
        ...context,
        conditions: [...context.conditions, "react-native"],
      };
      const resolved = nextResolve(prepared, selectedContext);

      if (!resolved.url.startsWith("file:")) return resolved;
      application.checkAsset(
        fileURLToPath(resolved.url),
        resolved.url.includes("/@react-navigation/elements/"),
      );
      const entry = application.nativeEntry(
        specifier,
        fileURLToPath(resolved.url),
      );

      return entry === fileURLToPath(resolved.url)
        ? resolved
        : nextResolve(pathToFileURL(entry).href, selectedContext);
    } catch (error) {
      throw application.explain(
        error,
        specifier,
        context.parentURL ?? process.cwd(),
      );
    }
  },
  load(url, context, nextLoad) {
    // Navigation imports its bundled header icons even when headers are disabled.
    if (
      url.startsWith("file:") &&
      application.checkAsset(
        fileURLToPath(url),
        url.includes("/@react-navigation/elements/"),
      )
    ) {
      return {
        format: "commonjs",
        source: assetSource(fileURLToPath(url)),
        shortCircuit: true,
      };
    }

    return nextLoad(url, context);
  },
});
