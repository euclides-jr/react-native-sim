const path = require("node:path");
const resolvePlatform = require("../../src/rntl/resolver.cjs");

module.exports = resolvePlatform([
  __dirname,
  path.resolve(__dirname, "../../examples"),
]);
