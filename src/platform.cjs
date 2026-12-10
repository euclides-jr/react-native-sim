const os = process.env.REACT_NATIVE_SIM_PLATFORM ?? "ios";

if (os !== "ios" && os !== "android")
  throw new Error("REACT_NATIVE_SIM_PLATFORM must be ios or android");

module.exports = Object.freeze({
  os,
  version: os === "ios" ? 18 : 35,
  width: os === "ios" ? 390 : 412,
  height: os === "ios" ? 844 : 915,
});
