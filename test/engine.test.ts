import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryEngine } from "../src/engine.ts";

test("visible lookup excludes hidden subtrees and reset clears state", () => {
  const e = new MemoryEngine();

  e.commit({
    id: 0,
    type: "Root",
    hidden: false,
    children: [
      { id: 1, type: "Text", label: "hello", hidden: false, children: [] },
      {
        id: 2,
        type: "View",
        hidden: true,
        children: [
          { id: 3, type: "Text", label: "hello", hidden: false, children: [] },
        ],
      },
    ],
  });
  assert.equal(e.find("hello").id, 1);
  e.reset();
  assert.throws(() => e.find("hello"));
});
test("ambiguous matches fail explicitly", () => {
  const e = new MemoryEngine();

  e.commit({
    id: 0,
    type: "Root",
    hidden: false,
    children: [1, 2].map((id) => ({
      id,
      type: "Text",
      label: "same",
      hidden: false,
      children: [],
    })),
  });
  assert.throws(() => e.find("same"), /found 2/);
});
