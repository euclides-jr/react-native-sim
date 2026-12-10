const path = require("node:path");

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

  return options.defaultResolver(request, options);
};
