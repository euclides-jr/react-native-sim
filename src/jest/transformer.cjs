const { createTransformer } = require("babel-jest");

module.exports = createTransformer({
  babelrc: false,
  configFile: false,
  presets: [
    require.resolve("@babel/preset-typescript"),
    [require.resolve("@babel/preset-react"), { runtime: "automatic" }],
  ],
  plugins: [
    require.resolve("@babel/plugin-transform-modules-commonjs"),
    require.resolve("@babel/plugin-transform-dynamic-import"),
  ],
});
