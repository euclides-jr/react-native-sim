const path = require("node:path");
const { createLoader } = require("../loader.cjs");
const loaders = new Map();

const adapters = {
  "react-native": "react-native.tsx",
  "react-native-safe-area-context": "safe-area.tsx",
  "react-native-screens": "screens.tsx",
};

module.exports = (request, options) => {
  if (Object.hasOwn(adapters, request)) {
    return path.resolve(__dirname, "../compat", adapters[request]);
  }

  if (request.startsWith("react-native/")) {
    throw new Error(`Unsupported React Native deep import: ${request}`);
  }

  const basedir = options.basedir.replaceAll("\\", "/");

  if (
    (basedir.includes("/@react-navigation/native-stack/lib/module/") &&
      /^(\.\.\/|\.\/)views\/NativeStackView(\.js)?$/.test(request)) ||
    (basedir.endsWith("/@react-navigation/native/lib/module") &&
      /^\.\/use(Linking|DocumentTitle|BackButton)(\.js)?$/.test(request))
  ) {
    request = request.replace(/(\.js)?$/, ".native.js");
  }

  if (
    basedir.includes("/@react-navigation/elements/lib/module") &&
    request.endsWith(".png")
  ) {
    return path.resolve(__dirname, "navigation-icon.cjs");
  }

  const root = options.rootDir ?? process.cwd();

  if (!loaders.has(root)) loaders.set(root, createLoader(root));
  const loader = loaders.get(root);

  try {
    const prepared = loader.prepare(request, options.basedir);
    const selectedOptions = {
      ...options,
      conditions: [...(options.conditions ?? []), "react-native"],
    };
    const resolved = options.defaultResolver(prepared, selectedOptions);
    const entry = loader.nativeEntry(request, resolved);
    const filename =
      entry === resolved
        ? resolved
        : options.defaultResolver(entry, selectedOptions);

    loader.checkAsset(filename);

    return filename;
  } catch (error) {
    throw loader.explain(error, request, options.basedir);
  }
};
