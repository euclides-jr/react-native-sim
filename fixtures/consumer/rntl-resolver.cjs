const path = require("node:path");
const createPlatformResolver = require("react-native-sim-prototype/rntl/resolver");

module.exports = createPlatformResolver([path.join(__dirname, "app")]);
