const path = require("node:path");
const nativeResolver = require("react-native/jest/resolver");

module.exports = (request, options) => {
  const directory = path.resolve(__dirname);

  if (
    request === "react-native" &&
    (options.basedir === directory ||
      options.basedir === path.resolve(directory, "../../examples"))
  )
    return path.join(directory, "platform.ts");

  return nativeResolver(request, options);
};
