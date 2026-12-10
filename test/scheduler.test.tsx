import React, { useEffect, useState } from "react";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setTimeout as hostTimeout,
  clearTimeout as hostClearTimeout,
} from "node:timers";
import { Pressable, Text } from "react-native";
import { mount } from "../src/runtime.tsx";

test("virtual timers wait for advancement and flush effects at each deadline", async () => {
  function App() {
    const [stage, setStage] = useState(0);

    useEffect(() => {
      if (stage === 2) return;
      const handle = setTimeout(() => setStage((value) => value + 1), 10);

      return () => clearTimeout(handle);
    }, [stage]);

    return <Text>{`stage ${stage}`}</Text>;
  }

  const app = await mount(<App />);

  try {
    assert.equal(app.now(), 0);
    assert.equal(app.pendingTimers(), 1);
    app.visible("stage 0");
    await app.advanceTime(9);
    app.visible("stage 0");
    await app.advanceTime(11);
    app.visible("stage 2");
    assert.equal(app.now(), 20);
    assert.equal(app.pendingTimers(), 0);
  } finally {
    await app.close();
  }
});

test("equal deadlines are FIFO, microtasks settle between callbacks, and frames use virtual timestamps", async () => {
  const events: string[] = [];

  function App() {
    useEffect(() => {
      setTimeout(() => {
        events.push("first");
        Promise.resolve().then(() => {
          events.push("microtask");
          setTimeout(() => events.push("nested"), 0);
        });
      }, 0);
      setTimeout(() => events.push("second"), 0);
      requestAnimationFrame((time) => {
        events.push(`frame ${time}`);
        requestAnimationFrame((next) => events.push(`next ${next}`));
      });
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    assert.deepEqual(events, []);
    await app.advanceTime(0);
    assert.deepEqual(events, ["first", "microtask", "second", "nested"]);
    await app.advanceTime(16);
    assert.equal(events.at(-1), "frame 16");
    await app.runAllTimers();
    assert.equal(events.at(-1), "next 32");
    assert.equal(app.now(), 32);
  } finally {
    await app.close();
  }
});

test("timeouts, intervals, and frames support cancellation, arguments, and finite draining", async () => {
  const events: string[] = [];

  function App() {
    useEffect(() => {
      clearTimeout(setTimeout(() => events.push("cancelled timeout"), 5));
      cancelAnimationFrame(
        requestAnimationFrame(() => events.push("cancelled frame")),
      );
      setTimeout((value: string) => events.push(value), 5, "argument");
      let count = 0;
      const interval = setInterval(() => {
        events.push(`interval ${++count}`);
        if (count === 2) clearInterval(interval);
      }, 3);
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    await app.runAllTimers();
    assert.deepEqual(events, ["interval 1", "argument", "interval 2"]);
    assert.equal(app.now(), 6);
    assert.equal(app.pendingTimers(), 0);
  } finally {
    await app.close();
  }
});

test("recurring work is bounded and invalid advances leave the clock unchanged", async () => {
  function App() {
    useEffect(() => {
      const timer = setInterval(() => {}, 1);

      return () => clearInterval(timer);
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    await assert.rejects(app.advanceTime(-1), /nonnegative/);
    await assert.rejects(app.advanceTime(Infinity), /finite/);
    await assert.rejects(app.runAllTimers(0), /positive integer/);
    assert.equal(app.now(), 0);
    await assert.rejects(app.runAllTimers(3), /Timer limit 3 exceeded/);
    assert.equal(app.now(), 3);
    assert.equal(app.pendingTimers(), 1);
  } finally {
    await app.close();
  }
});

test("async event handlers progress only when their virtual timers run and errors propagate", async () => {
  function App() {
    const [value, setValue] = useState("ready");

    return (
      <>
        <Text>{value}</Text>
        <Pressable
          accessibilityLabel="Async"
          onPress={async () => {
            setValue("waiting");
            await new Promise((resolve) => setTimeout(resolve, 10));
            setValue("finished");
          }}
        />
        <Pressable
          accessibilityLabel="Fail"
          onPress={async () => {
            await new Promise((resolve) => setTimeout(resolve, 5));
            throw new Error("async failed");
          }}
        />
      </>
    );
  }

  const app = await mount(<App />);

  try {
    await app.press("Async");
    app.visible("waiting");
    await app.advanceTime(10);
    app.visible("finished");
    await app.press("Fail");
    await assert.rejects(app.advanceTime(5), /async failed/);
    app.visible("finished");
  } finally {
    await app.close();
  }
});

test("timer queues and cancellation are local to each mount; host timers remain real", async () => {
  let firstCalls = 0;
  let secondCalls = 0;
  let firstHandle: ReturnType<typeof setTimeout>;

  function First() {
    useEffect(() => {
      firstHandle = setTimeout(() => firstCalls++, 10);
    }, []);

    return null;
  }

  function Second() {
    useEffect(() => {
      setTimeout(() => secondCalls++, 10);
    }, []);

    return (
      <Pressable
        accessibilityLabel="Foreign cancel"
        onPress={() => clearTimeout(firstHandle)}
      />
    );
  }

  const first = await mount(<First />);
  const second = await mount(<Second />);
  const hostHandle = setTimeout(() => {
    throw new Error("host timeout should be cancelled");
  }, 10000);

  try {
    assert.equal(typeof hostHandle, "object");
    await second.press("Foreign cancel");
    await first.advanceTime(10);
    assert.equal(firstCalls, 1);
    assert.equal(secondCalls, 0);
    assert.equal(second.now(), 0);
    await second.close();
    await assert.rejects(second.advanceTime(10), /App is closed/);
    assert.equal(secondCalls, 0);
  } finally {
    clearTimeout(hostHandle);
    await first.close();
    await second.close();
  }

  const directHandle = hostTimeout(() => {}, 10000);

  hostClearTimeout(directHandle);
});

test("timer callback failures surface at the controlling operation", async () => {
  function App() {
    useEffect(() => {
      setTimeout(() => {
        throw new Error("timer failed");
      }, 5);
    }, []);

    return null;
  }

  const app = await mount(<App />);

  try {
    await assert.rejects(app.advanceTime(5), /timer failed/);
    assert.equal(app.now(), 5);
    assert.equal(app.pendingTimers(), 0);
  } finally {
    await app.close();
  }
});

test("immediates are explicitly advanced and a recursive zero-delay chain hits its bound", async () => {
  const events: string[] = [];

  function App() {
    useEffect(() => {
      clearImmediate(setImmediate(() => events.push("cancelled")));
      setImmediate((value: string) => events.push(value), "immediate");
      setTimeout(() => events.push("timeout"), -1);
    }, []);

    return (
      <Pressable
        accessibilityLabel="Recur"
        onPress={() => {
          const recur = () => {
            setTimeout(recur, 0);
          };

          setTimeout(recur, 0);
        }}
      />
    );
  }

  const app = await mount(<App />);

  try {
    assert.deepEqual(events, []);
    await app.advanceTime(0);
    assert.deepEqual(events, ["immediate", "timeout"]);
    await app.press("Recur");
    await assert.rejects(app.advanceTime(0, 4), /Timer limit 4 exceeded/);
    assert.equal(app.now(), 0);
  } finally {
    await app.close();
  }
});

test("invalid scheduled callbacks and delays fail before enqueuing work", async () => {
  function App() {
    return (
      <>
        <Pressable
          accessibilityLabel="Bad callback"
          onPress={() => setTimeout(null as any, 1)}
        />
        <Pressable
          accessibilityLabel="Bad delay"
          onPress={() => setTimeout(() => {}, Infinity)}
        />
      </>
    );
  }

  const app = await mount(<App />);

  try {
    await assert.rejects(
      app.press("Bad callback"),
      /callback must be a function/,
    );
    await assert.rejects(app.press("Bad delay"), /finite/);
    assert.equal(app.pendingTimers(), 0);
  } finally {
    await app.close();
  }
});
