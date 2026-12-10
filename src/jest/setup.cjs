const { cleanup } = require("./runtime.ts");

globalThis.afterEach(cleanup);
