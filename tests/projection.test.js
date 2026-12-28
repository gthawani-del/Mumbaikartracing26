import test from "node:test";
import assert from "node:assert/strict";
import { projectionPool } from "../src/projection.js";

test("projected points stay independent until frame end and reuse storage on the next frame", () => {
  const points = projectionPool();
  const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -10, 1];
  points.begin(m, 800, 450, 200);
  const p = points.project(1, 2, 0);
  const q = points.project(0, 0, 11);
  assert.deepEqual(p, [420, 185, 20, 10]);
  assert.equal(q[2], 200 / 0.45);
  assert.equal(q[3], -1);
  points.begin(m, 400, 300, 100);
  assert.equal(points.project(1, 2, 0), p);
  assert.deepEqual(p, [210, 130, 10, 10]);
});
