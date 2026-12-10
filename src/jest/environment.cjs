const { TestEnvironment } = require("jest-environment-node");

module.exports = class SimulatorEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context);

    const reject = () => {
      throw new Error(
        "react-native-sim uses its own app clock. Jest fake timers are unsupported; use app.advanceTime() or app.runAllTimers().",
      );
    };

    this.fakeTimers.useFakeTimers = reject;
    this.fakeTimersModern.useFakeTimers = reject;
    // Neither fake implementation can install itself. Restoring legacy timers
    // would otherwise overwrite the simulator's context-aware real-timer mode.
    this.fakeTimers.useRealTimers = () => {};

    this.fakeTimersModern.useRealTimers = () => {};
  }
};
