import test from "node:test";
import assert from "node:assert/strict";
import { deadline, frameDue } from "../src/pacing.js";

test("30 Hz holds through small callback jitter", () => {
  let due = 0,
    count = 0;
  for (let i = 0; i < 600; i++) {
    const now = (i * 1000) / 60 + Math.sin(i);
    if (now + 2 < due) continue;
    due = deadline(now, due);
    count++;
  }
  assert.equal(count, 300);
});

test("late frames drop stale deadlines instead of bursting", () => {
  assert.equal(deadline(1000, 100), 1000 + 1000 / 30);
  assert.ok(deadline(115, 100) > 131);
});

test("one late callback leaves the next refresh available for recovery", () => {
  const period = 1000 / 30;
  assert.ok(deadline(2 * period, period) <= 2.5 * period + 0.01);
});

test("a 100 ms scheduling pause recovers within the same second", () => {
  let due = 0,
    count = 0;
  for (let i = 0; i < 60; i++) {
    if (i >= 20 && i < 26) continue;
    const now = (i * 1000) / 60;
    if (now + 2 < due) continue;
    due = deadline(now, due);
    count++;
  }
  assert.equal(count, 30);
});

test("fast displays space recovery frames and discard old work on resume", () => {
  assert.equal(frameDue(110, 80, 100), false);
  assert.equal(frameDue(116, 80, 100), true);
  assert.equal(frameDue(120, 150, 95), false);
  assert.equal(deadline(500, 100), 500 + 1000 / 30);
});
