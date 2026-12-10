const { assetSource } = require("../loader.cjs");

module.exports = {
  process: (_source, filename) => ({ code: assetSource(filename) }),
};
