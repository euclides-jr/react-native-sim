const path = require("node:path");
const nativeResolver = require("react-native/jest/resolver");

module.exports = function createPlatformResolver(applicationDirectories) {
  const directories = applicationDirectories.map((directory) =>
    path.resolve(directory),
  );
  const facade = require.resolve("./platform.ts");

  return (request, options) => {
    const basedir = path.resolve(options.basedir);
    const navigation = basedir
      .replaceAll("\\", "/")
      .match(
        /\/node_modules\/@react-navigation\/native\/lib\/(module|commonjs)$/,
      );

    if (
      request === "react-native" &&
      (navigation ||
        directories.some(
          (directory) =>
            basedir === directory || basedir.startsWith(directory + path.sep),
        ))
    )
      return facade;

    return nativeResolver(request, options);
  };
};
