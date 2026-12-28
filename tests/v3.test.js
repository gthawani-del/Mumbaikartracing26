import test from "node:test";
import assert from "node:assert/strict";
import { phase, DURATION, pose } from "../src/mechanics.js";
test("reverse gate traverses exactly the same joint positions", () => {
  for (let i = 0; i <= 40; i++) {
    const f = phase("bike", DURATION * (1 - i / 40));
    const b = phase("auto", (DURATION * i) / 40);
    assert.ok(Math.abs(f - b) < 1e-6);
  }
});
test("canopy clears before chassis docks, rider deploys in between", () => {
  const middle = pose(0.5);
  assert.equal(pose(0).open, 0);
  assert.equal(middle.open, 1);
  assert.equal(middle.dock, 0);
  assert.ok(middle.rider > 0);
  assert.equal(pose(1).dock, 1);
  assert.equal(pose(1).rider, 1);
});
