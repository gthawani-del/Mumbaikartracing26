import test from "node:test";
import assert from "node:assert/strict";
import { viewIndex, nextScale, relativeDistance } from "../src/realism.js";
test("rear view and full rotation meet at the same tile", () => {
  assert.equal(viewIndex(0, 72), 0);
  assert.equal(viewIndex(-Math.PI / 2, 72), 54);
  assert.equal(viewIndex(2 * Math.PI, 72), 0);
});
test("objects stay visible across lap boundary", () => {
  assert.equal(relativeDistance(5, 995, 1000), 10);
  assert.equal(relativeDistance(995, 2005, 1000), -10);
});
test("resolution recovers with headroom and stays bounded under load", () => {
  assert.equal(nextScale(1, 22), 0.9);
  assert.equal(nextScale(0.7, 12), 0.7);
  assert.equal(nextScale(0.9, 29), 0.9);
  assert.equal(nextScale(0.9, 51), 1);
});
