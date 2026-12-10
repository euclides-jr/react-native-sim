import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryEngine, type View } from "../src/engine.ts";

test("committed snapshots and query results cannot mutate engine state", () => {
  const root: View = {
    id: 0,
    type: "Root",
    hidden: false,
    children: [
      {
        id: 1,
        type: "View",
        label: "parent",
        hidden: false,
        children: [
          { id: 2, type: "Text", label: "child", hidden: false, children: [] },
        ],
      },
    ],
  };
  const engine = new MemoryEngine();

  engine.commit(root);
  root.children[0].label = "changed input";
  root.children[0].children.length = 0;
  const result = engine.find("parent");

  result.label = "changed result";
  result.children[0].label = "changed child";
  result.children.length = 0;
  assert.equal(engine.find("parent").children[0].label, "child");
  assert.equal(engine.find("child").id, 2);
});
