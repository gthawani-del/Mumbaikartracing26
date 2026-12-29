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

import { orbit, STEPS, VIEWS } from "../src/mechanics.js";
import { layout } from "../src/atlas.js";
test("camera returns to chase and all joint and road poses fit the atlas", () => {
  assert.equal(STEPS + 2 * VIEWS, layout.fold[1] * layout.fold[2]);
  assert.equal(orbit(0).yaw, 0);
  assert.equal(orbit(1).yaw, 0);
  assert.ok(orbit(.55).yaw > Math.PI / 3);
  for (const key of ["open","fold","rider","dock","axle","steering","fairing"]) {
    let prev = 0;
    for(let i=0;i<STEPS;i++) {
      const t = i/(STEPS-1);
      const next = pose(t)[key];
      assert.ok(next >= prev && next <= 1);
      assert.ok(Math.abs(orbit(phase("auto",DURATION*t)).yaw-orbit(t).yaw)<1e-10);
      prev = next;
    }
    assert.equal(prev, 1);
  }
});
